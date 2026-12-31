import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentHostOpening,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
  IAutoMoviePlanarRegion,
} from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { combineHostPlans } from "./combineHostPlans";
import { preparePoint, prepareRelative } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion";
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
 * separately, testing the selected host once, and reporting incomplete
 * cuts with their exact missing depth while leaving the host whole (#8828).
 */
export function cutHostOpening(props: {
  readonly builder: IEnvironmentBuilder;
  readonly entryId: string;
  readonly opening: IAutoMovieEnvironmentHostOpening;
  /** Placement of this fill in the owning layout, including the region when present. */
  readonly path?: IAutoMovieEnvironmentAnchor["path"];
  readonly hosts: readonly IHostMatter[];
  readonly hostIndex?: ReturnType<typeof prepareHostMatterIndex>;
  readonly basePath?: readonly (string | number)[];
  readonly onHostTested?: (hostId: string) => void;
}): {
  readonly applied: boolean;
  readonly clipped?: readonly IAutoMoviePlanarRegion[];
  readonly model?: ReturnType<typeof openingFill>["model"];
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
  const posed = (model: ReturnType<IEnvironmentBuilder["lookup"]>) =>
    (props.path && props.builder.poseAt?.(props.path, model)) ?? model.poses?.get(props.opening.id);
  const fill = openingFill(
    props.builder,
    props.entryId,
    props.opening.fill,
    [...basePath, "fill"],
    posed,
  );
  const { width, height, clear, leaves } = fill;

  const cutRing: readonly IAutoMovieVector2[] =
    props.opening.outline ?? [
      { x: -width / 2, y: 0 },
      { x: width / 2, y: 0 },
      { x: width / 2, y: height },
      { x: -width / 2, y: height },
    ];

  const inlineHost: IHostMatter | undefined = props.opening.host
    ? {
        id: props.opening.hostId ?? props.opening.id,
        ...props.opening.host,
      }
    : undefined;
  const hostIdLabel: string = props.opening.hostId ?? inlineHost?.id ?? props.opening.id;
  const index = props.hostIndex ?? prepareHostMatterIndex(props.hosts);
  const named = props.opening.hostId !== undefined ? index.byId.get(props.opening.hostId) : undefined;
  const target = props.opening.hostId === undefined ? inlineHost : named;

  if (!target) {
    const candidates = index.ambiguous.get(hostIdLabel);
    faults.push(
      new EnvironmentFault(
        [...basePath, "hostId"],
        candidates ? `Ambiguous host matter "${hostIdLabel}": ${candidates.join(", ")}` :
          `Unknown host matter "${hostIdLabel}"`,
        candidates ? { kind: "alternatives", values: candidates } : undefined,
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

  const host = inlineHost ?? target;
  const hostsTested = 1;
  props.onHostTested?.(target.id);
  // A local tool frame locates a cut. The named solid still owns its extent.
  // Project both skins into the tool plane so a grazing cut cannot pass as
  // a through opening. Side bores and terrain have their own boundary tests.
  const projected = named && inlineHost && named.type !== "hillside" &&
    !(named.type === "slab" && inlineHost.type === "wall" && props.opening.kind === "mouth")
    ? prepareRelative(host.frame)(named.frame) : undefined;
  const normal = projected && rotateVector(projected.rotation, { x: 0, y: 0, z: 1 });
  const thickness = projected && normal && named
    ? named.thickness / Math.abs(normal.z) : host.thickness;
  const cutDepth: number = props.opening.cutDepth ?? host.thickness;
  // A wall parallel to the cut overflows the quotient, and no depth pierces it.
  if (cutDepth < thickness || thickness === Infinity) {
    const missingDepth: number = thickness - cutDepth;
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

  const ring = { outer: cutRing };
  const domains = host.domains ?? (host.outline ? [{ outer: host.outline, holes: host.holes }] : undefined);
  const clipped = domains
    ? combineHostPlans(domains, [ring], "intersection")
    : { success: true as const, value: [ring] };
  if (!clipped.success)
    for (const error of clipped.errors)
      faults.push(new EnvironmentFault([...basePath, "outline"], error.reason));
  let pieces: readonly IAutoMoviePlanarRegion[] = clipped.value ?? [];
  if (projected && named && normal) {
    const extent = named.domains ?? (named.outline ? [{ outer: named.outline, holes: named.holes }] : []);
    const tool = preparePoint(projected);
    for (const z of [-named.thickness / 2, named.thickness / 2]) {
      const point = (p: IAutoMovieVector2) => tool({ ...p, z });
      pieces = combineHostPlans(pieces, extent.map((piece) => ({
        outer: piece.outer.map(point), holes: piece.holes?.map((h) => h.map(point)),
      })), "intersection").value ?? [];
    }
    const offset = projected.position;
    if (pieces.some(({ outer }) => outer.some((p) => {
      const dz = offset.z - ((p.x - offset.x) * normal.x + (p.y - offset.y) * normal.y) / normal.z;
      return 2 * Math.abs(dz) + thickness > cutDepth;
    }))) pieces = [];
  }
  const area = pieces.reduce((total, piece: IAutoMoviePlanarRegion) =>
    total + Math.abs(measurePlanarArea(piece.outer)) -
      (piece.holes ?? []).reduce((sum, h) => sum + Math.abs(measurePlanarArea(h)), 0), 0);
  if (area <= 0) {
    faults.push(new EnvironmentFault([...basePath, "outline"], `Opening "${props.opening.id}" misses "${host.id}"`));
    return { applied: false, hostId: host.id, frame: null, width, height, clear, passage: null,
      sight: null, leaves, missingDepth: 0, genusDelta: 0, openEdges: 0, removedVolume: 0, hostsTested, faults };
  }
  const openEdges = 0;
  const removedVolume = area * thickness;
  let cachedGenusDelta: number | undefined;

  // Separate sight vs walkable passage: a window/skylight admits sight without passage.
  const sight: IAutoMovieVector3 | null = clear;
  const passage: IAutoMovieVector3 | null = props.opening.sightOnly
    ? null
    : fill.passage;

  return {
    applied: true,
    clipped: pieces,
    model: fill.model && (posed(fill.model) ?? fill.model),
    hostId: target.id,
    frame: host.frame,
    width,
    height,
    clear,
    passage,
    sight,
    leaves,
    missingDepth: 0,
    get genusDelta(): number {
      if (cachedGenusDelta === undefined) {
        cachedGenusDelta = host.outline
          ? measureSlabCuts(
              host.outline,
              host.thickness,
              [{ id: props.opening.id, ring: cutRing, cutDepth }],
              basePath,
            ).genusDelta
          : 1;
      }
      return cachedGenusDelta;
    },
    openEdges,
    removedVolume,
    hostsTested,
    faults,
  };
}
