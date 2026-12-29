import type {
  IAutoMovieEnvironmentHostOpening,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { preparePoint } from "../rigid-transforms/rigidTransform";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IHostMatter } from "./IHostMatter";
import type { IOpeningLeaf } from "./IOpeningLeaf";
import { measureSlabCuts } from "./measureSlabCuts";
import { openingFill } from "./openingFill";
import { prepareHostMatterIndex } from "./prepareHostMatterIndex";

/**
 * Cut an opening through any host matter (wall, sloping deck, vault, tube or hillside),
 * reusing `openingFill` in the host's local frame, answering passage and sight
 * separately, pruning distant matter with a spatial index, and reporting incomplete
 * cuts with their exact missing depth while leaving the host whole (#8828).
 */
export function cutHostOpening(props: {
  readonly builder: IEnvironmentBuilder;
  readonly entryId: string;
  readonly opening: IAutoMovieEnvironmentHostOpening;
  readonly hosts: readonly IHostMatter[];
  readonly hostIndex?: ReturnType<typeof prepareHostMatterIndex>;
  readonly basePath?: readonly (string | number)[];
  readonly onHostTested?: (hostId: string) => void;
}): {
  readonly applied: boolean;
  readonly hostId: string;
  readonly frame: IAutoMovieRigidTransform | null;
  readonly width: number;
  readonly height: number;
  readonly clear: IAutoMovieVector3 | null;
  readonly passage: IAutoMovieVector3 | null;
  readonly sight: IAutoMovieVector3 | null;
  readonly leaves: readonly IOpeningLeaf[];
  readonly missingDepth: number;
  readonly genusDelta: number;
  readonly openEdges: number;
  readonly removedVolume: number;
  readonly hostsTested: number;
  readonly faults: readonly EnvironmentFault[];
} {
  const basePath: readonly (string | number)[] = props.basePath ?? [
    "entries",
    props.entryId,
    "openings",
    props.opening.id,
  ];
  const faults: EnvironmentFault[] = [];
  const fill = openingFill(
    props.builder,
    props.entryId,
    props.opening.fill,
    [...basePath, "fill"],
  );
  const { width, height, clear, leaves } = fill;

  const cutRing: readonly IAutoMovieVector2[] =
    props.opening.outline ?? [
      { x: -width / 2, y: 0 },
      { x: width / 2, y: 0 },
      { x: width / 2, y: height },
      { x: -width / 2, y: height },
    ];

  // Locate target host via inline host declaration or O(1) map + spatial bounds pruning.
  const inlineHost: IHostMatter | undefined = props.opening.host
    ? {
        id: props.opening.hostId ?? props.opening.id,
        ...props.opening.host,
      }
    : undefined;
  const hostIdLabel: string = props.opening.hostId ?? inlineHost?.id ?? props.opening.id;
  const index = props.hostIndex ?? prepareHostMatterIndex(props.hosts);
  const target: IHostMatter | undefined =
    inlineHost ??
    (props.opening.hostId !== undefined ? index.byId.get(props.opening.hostId) : undefined);

  if (!target) {
    faults.push(
      new EnvironmentFault(
        [...basePath, "hostId"],
        `Unknown host matter "${hostIdLabel}"`,
      ),
    );
    return {
      applied: false,
      hostId: hostIdLabel,
      frame: null,
      width,
      height,
      clear,
      passage: null,
      sight: null,
      leaves,
      missingDepth: 0,
      genusDelta: 0,
      openEdges: 0,
      removedVolume: 0,
      hostsTested: 0,
      faults,
    };
  }

  // Build spatial query box around the opening in world space to prune distant matter.
  const openingBounds: IAutoMovieWorldBounds = computeOpeningBounds(
    target.frame,
    cutRing,
    target.thickness,
  );
  const nearby: readonly IHostMatter[] = inlineHost ? [inlineHost] : index.nearby(openingBounds);

  let hostsTested: number = 0;
  let matched: IHostMatter | undefined;
  for (const candidate of nearby) {
    ++hostsTested;
    props.onHostTested?.(candidate.id);
    if (candidate.id === target.id) {
      matched = candidate;
    }
  }
  const host: IHostMatter = matched ?? target;
  if (!matched) {
    ++hostsTested;
    props.onHostTested?.(host.id);
  }

  const cutDepth: number = props.opening.cutDepth ?? host.thickness;
  if (cutDepth + 1e-12 < host.thickness) {
    const missingDepth: number = host.thickness - cutDepth;
    faults.push(
      new EnvironmentFault(
        [...basePath, "cutDepth"],
        `Opening "${props.opening.id}" does not pass through ${host.type} "${host.id}"; missing ${Number(missingDepth.toFixed(6))} m`,
      ),
    );
    return {
      applied: false,
      hostId: host.id,
      frame: host.frame,
      width,
      height,
      clear,
      passage: null,
      sight: null,
      leaves,
      missingDepth,
      genusDelta: 0,
      openEdges: 0,
      removedVolume: 0,
      hostsTested,
      faults,
    };
  }

  // If the host supplies a 2D outline, compute exact genus and removed volume.
  let genusDelta: number = 1;
  let openEdges: number = 0;
  let removedVolume: number = 0;
  if (host.outline && host.outline.length >= 3) {
    const slab = measureSlabCuts(
      host.outline,
      host.thickness,
      [{ id: props.opening.id, ring: cutRing, cutDepth }],
      basePath,
    );
    genusDelta = slab.genusDelta;
    openEdges = slab.openEdges;
    removedVolume = slab.removedVolume;
    faults.push(...slab.faults);
  } else {
    removedVolume = Math.max(0, width * height) * host.thickness;
  }

  // Separate sight vs walkable passage: a window/skylight admits sight without passage.
  const sight: IAutoMovieVector3 | null = clear;
  const passage: IAutoMovieVector3 | null = props.opening.sightOnly
    ? null
    : fill.passage;

  return {
    applied: true,
    hostId: host.id,
    frame: host.frame,
    width,
    height,
    clear,
    passage,
    sight,
    leaves,
    missingDepth: 0,
    genusDelta,
    openEdges,
    removedVolume,
    hostsTested,
    faults,
  };
}

function computeOpeningBounds(
  frame: IAutoMovieRigidTransform,
  ring: readonly IAutoMovieVector2[],
  thickness: number,
): IAutoMovieWorldBounds {
  const toWorld = preparePoint(frame);
  const halfZ: number = Math.max(thickness * 0.5, 0.05);
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (const p of ring) {
    for (const z of [-halfZ, halfZ]) {
      const w = toWorld({ x: p.x, y: p.y, z });
      if (w.x < minX) minX = w.x;
      if (w.y < minY) minY = w.y;
      if (w.z < minZ) minZ = w.z;
      if (w.x > maxX) maxX = w.x;
      if (w.y > maxY) maxY = w.y;
      if (w.z > maxZ) maxZ = w.z;
    }
  }
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
  };
}
