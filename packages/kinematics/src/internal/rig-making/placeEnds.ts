import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieModelProducts,
  IAutoMovieResolvedRig,
  IAutoMovieRigEnd,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IMadeRig } from "./IMadeRig";
import type { IOpenRig } from "./IOpenRig";
import type { IRigFinding } from "./IRigFinding";
import { rigAnswer } from "./rigAnswer";
import { rigFinding } from "./rigFinding";

/**
 * Give each end that states none its place at rest: where its site lies in the frame of
 * its first link while every joint has its rest value.
 *
 * With rest values of 0 that is the product of the frames of the joints. Any other rest
 * needs one sweep of the rig without those ends, as the admission mends it where it has a
 * fault. If the sweep fails, the ends rest as if all rest values were 0, which a warning
 * tells. An end that names nothing is left out with an error.
 */
export function placeEnds(
  rig: IOpenRig,
): IAutoMovieStagingResult<IMadeRig, IMadeRig> {
  if (rig.ends.every((end) => end.rest !== undefined))
    return { success: true, value: { ...rig, ends: rig.ends.map((end) => ({ ...end, rest: end.rest! })) } };
  const sites = new Map((rig.sites ?? []).map((site) => [site.id, site.on]));
  // On a malformed input the first declaration still owns its name.
  if (sites.size !== rig.sites?.length)
    for (let i: number = (rig.sites?.length ?? 0) - 1; i >= 0; --i) {
      const site = rig.sites![i]!;
      sites.set(site.id, site.on);
    }
  const errors: IRigFinding[] = [];
  const warnings: IRigFinding[] = [];
  const frames: ReadonlyMap<string, IAutoMovieRigidTransform> = restFrames();
  const ends: readonly IAutoMovieRigEnd[] = rig.ends.flatMap((
    end,
    index: number,
  ): readonly IAutoMovieRigEnd[] => {
    if (end.rest !== undefined) return [{ ...end, rest: end.rest }];
    const from: IAutoMovieRigidTransform | undefined = frames.get(end.from);
    const on = sites.get(end.site);
    const link: IAutoMovieRigidTransform | undefined = on?.type === "link" ? frames.get(on.id) : undefined;
    if (from !== undefined && on?.type === "link" && link !== undefined)
      return [{
        ...end,
        rest: AutoMovieGeometryRigidTransform.prepareRelative(from)(
          AutoMovieGeometryRigidTransform.prepareCompose(link)(on.frame),
        ),
      }];
    errors.push(lost(end, index, from !== undefined, on?.type));
    return [];
  });
  return rigAnswer({ ...rig, ends }, errors, warnings);

  /** Frames of all links in the root while every joint has its rest value. */
  function restFrames(): ReadonlyMap<string, IAutoMovieRigidTransform> {
    if (
      (rig.joints ?? []).every((joint) => freedomsOf(joint).every((freedom) => freedom.rest === 0))
    )
      return framesAtZero(rig);
    const wanted = new Set<string>();
    for (const end of rig.ends) {
      if (end.rest !== undefined) continue;
      wanted.add(end.from);
      const on = sites.get(end.site);
      if (on?.type === "link") wanted.add(on.id);
    }
    const placed = AutoMovieKinematicsTreeSweep.rest(
      { ...rig, ends: [] },
      wanted,
    );
    if (placed) return placed;
    const swept: IAutoMovieStagingResult<ReadonlyMap<string, IAutoMovieRigidTransform>> = sweepRest(
      rig,
    );
    if (swept.success) return swept.value;
    errors.push(...swept.errors);
    warnings.push(rigFinding({
      kind: "missing",
      severity: "warning",
      segments: ["rig", "ends"],
      value: rig.ends.filter((end) => end.rest === undefined).map((end) => end.id).join(", "),
      expected: "A rig whose joints can be put at rest",
      reason: "The rest values cannot be applied to this rig, so these ends rest where every joint stands at 0.",
      fix: "Correct what else is reported of this rig, or state rest.",
    }));
    return framesAtZero(rig);
  }
}

function lost(
  end: IAutoMovieModelProducts.IStatedEnd,
  index: number,
  begins: boolean,
  on: "link" | "loose" | undefined,
): IRigFinding {
  if (begins && on === "loose")
    return rigFinding({
      kind: "missing",
      segments: ["rig", "ends", index, "rest"],
      value: end.id,
      expected: "The place of the site at rest",
      reason: `The site "${end.site}" rides matter that moves by itself, so no joint gives its place. The end is left out.`,
      fix: "State rest.",
    });
  return rigFinding({
    kind: "reference",
    segments: ["rig", "ends", index, begins ? "site" : "from"],
    value: begins ? end.site : end.from,
    expected: begins ? "A site of the rig" : "A link of the rig",
    reason: `The end "${end.id}" names no such part and is left out.`,
    fix: "Name a joint, the root or a site of the model.",
  });
}

/** Frames of all links in the root while every joint stands at 0. */
function framesAtZero(
  rig: IOpenRig,
): ReadonlyMap<string, IAutoMovieRigidTransform> {
  const frames: Map<string, IAutoMovieRigidTransform> = new Map([
    [rig.links[0]!.id, still()],
  ]);
  for (const joint of rig.joints ?? [])
    frames.set(joint.child, AutoMovieGeometryRigidTransform.prepareCompose(frames.get(joint.parent)!)(joint.frame));
  return frames;
}

/**
 * Frames of all links in the root at the rest values. What the admission mends is told when
 * the whole rig is admitted. Here it sees only what gives a link its place.
 */
function sweepRest(
  rig: IOpenRig,
): IAutoMovieStagingResult<ReadonlyMap<string, IAutoMovieRigidTransform>> {
  // The admission gives a rig wherever there is a link, and a made one has its root.
  const admitted: IAutoMovieResolvedRig = AutoMovieKinematicsRigAdmission.admit({
    rig: {
      ...rig,
      links: rig.links.map((link) => ({ ...link, solids: [] })),
      sites: [],
      ends: [],
      carriers: [],
      symmetries: [],
      habits: [],
      relations: [],
      loose: [],
      materials: [],
      landmarks: [],
      sounds: [],
    },
  }).value!;
  const swept: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = AutoMovieKinematicsTreeSweep.sweep(
    {
      rig: admitted,
      pose: {
        body: 0,
        root: still(),
        values: Float64Array.from(
          admitted.coordinates.map((coordinate) => coordinate.rest),
        ),
        velocity: null,
        rates: null,
      },
      want: {},
    },
  );
  if (!swept.success) return swept;
  const { frames } = swept.value;
  return {
    success: true,
    value: new Map(
      admitted.links.map(
        (link, index: number): [string, IAutoMovieRigidTransform] => {
          const at = (offset: number): number => frames[index * 7 + offset]!;
          return [
            link.id,
            {
              position: { x: at(0), y: at(1), z: at(2) },
              rotation: { x: at(3), y: at(4), z: at(5), w: at(6) },
            },
          ];
        },
      ),
    ),
  };
}

function still(): IAutoMovieRigidTransform {
  return {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieGeometryQuaternion.identity(),
  };
}

function freedomsOf(
  { motion }: IAutoMovieRigJoint,
): readonly IAutoMovieRigFreedom[] {
  return motion.type === "ball"
    ? [motion.x, motion.y, motion.twist]
    : motion.axes;
}
