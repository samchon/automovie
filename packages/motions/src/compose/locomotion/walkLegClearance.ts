import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieEntry,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanWalkLegClearance,
  IAutoMovieVector3,
} from "@automovie/interface";
import { walkLegCapsulesToes } from "./walkLegCapsules";
import { prepareWalkLegCapsulesApart } from "./walkLegCapsules";
import { walkLegCapsulesBones } from "./walkLegCapsules";
import { prepareWalkLegBindingInside } from "./walkLegBinding";
import { prepareWalkLegBindingRelative } from "./walkLegBinding";
import type { IWalkLegCapsulesPrepared } from "./walkLegCapsules";
import type { IWalkLegCapsulesCapsule } from "./walkLegCapsules";
import { WALK_LEG_CAPSULES_NAMES } from "./walkLegCapsules";
import type { IWalkLegCapsulesReadable } from "./walkLegCapsules";

/*
 * How far two legs of one body pass into each other, read as the tangle audit
 * reads them: each leg posed as the posture shows it (its hip, knee and ankle
 * and its thigh's and shank's rotations, `HumanLegChain`, and its foot's
 * rotation), and the deepest probe of either leg's thigh, shank, foot or toes
 * in a segment of the other beyond the probe's own reference depth there
 * (`AutoMovieMotionHumanAuditTangleModel.excess`). A planner that keeps it
 * within the audit's give (`AutoMovieEngineFilmTolerance.SELF`) keeps
 * two legs that cross, as a sideways recovery's do, clear of each other where
 * the audit would find them run through each other.
 */

/*
 * How far two legs pass into each other beyond what the body's reference
 * postures already share: the deepest probe of a segment of either in a
 * segment of the other less its reference depth there, as the tangle audit
 * reads every pair.
 * Parameter prepared: The body's leg-collider preparation (`prepare`).
 * Parameter one: One leg.
 * Parameter other: The other leg.
 * Returns: Metres; zero where no probe lies deeper than its reference.
 */
export function walkLegClearanceExcess(
  prepared: IWalkLegCapsulesPrepared,
  one: IAutoMovieMotionHumanWalkLegClearance.ILeg,
  other: IAutoMovieMotionHumanWalkLegClearance.ILeg,
): number {
  const m: IAutoMovieMotionHumanAuditTangleModel.IModel = prepared.model;
  const fits: ReadonlyMap<AutoMovieHumanoidBone, IWalkLegCapsulesCapsule> =
    prepared.capsules;
  const index: ReadonlyMap<AutoMovieHumanoidBone, number> = prepared.indices;

  // Each segment's capsule as posed: along the thigh's or the shank's line
  // from its joint, and carried rigidly with the foot for the foot and the
  // toes.
  function axes(
    leg: IAutoMovieMotionHumanWalkLegClearance.ILeg,
  ): [AutoMovieHumanoidBone, IAutoMovieVector3, IAutoMovieVector3][] {
    const names: Record<string, AutoMovieHumanoidBone> =
      WALK_LEG_CAPSULES_NAMES[leg.side];
    function lined(
      bone: AutoMovieHumanoidBone,
      joint: IAutoMovieVector3,
      end: IAutoMovieVector3,
    ): [AutoMovieHumanoidBone, IAutoMovieVector3, IAutoMovieVector3] {
      const fit: IWalkLegCapsulesCapsule = fits.get(bone)!;
      const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(end, joint),
      );
      return [
        bone,
        AutoMovieEngineVector3.add(
          joint,
          AutoMovieEngineVector3.scale(along, fit.lo),
        ),
        AutoMovieEngineVector3.add(
          joint,
          AutoMovieEngineVector3.scale(along, fit.hi),
        ),
      ];
    }
    function rigid(
      bone: AutoMovieHumanoidBone,
      joint: IAutoMovieVector3,
    ): [AutoMovieHumanoidBone, IAutoMovieVector3, IAutoMovieVector3] {
      const fit: IWalkLegCapsulesCapsule = fits.get(bone)!;
      return [
        bone,
        AutoMovieEngineVector3.add(
          joint,
          AutoMovieEngineQuaternion.rotateVector(leg.rotation, fit.from),
        ),
        AutoMovieEngineVector3.add(
          joint,
          AutoMovieEngineQuaternion.rotateVector(leg.rotation, fit.to),
        ),
      ];
    }
    return [
      lined(names.UpperLeg!, leg.hip, leg.knee),
      lined(names.LowerLeg!, leg.knee, leg.ankle),
      rigid(names.Foot!, leg.ankle),
      rigid(names.Toes!, walkLegCapsulesToes(prepared, leg)),
    ];
  }

  // A probe whose reference depth is unbounded, a corner of two colliders
  // that share one volume by their build, is set aside by the audit
  // (`AutoMovieMotionHumanAuditTangleModel.reference`): only the others are
  // read. A segment's collider and its probes lie inside its capsule, the
  // points of a thigh's or a shank's bone axis on its capsule's axis, so
  // the probes of one segment the audit reads can lie in another's collider
  // only where the first's capsule, or its axis where only points of a
  // thigh's or a shank's bone axis are read, comes within the second's
  // capsule's radius of its axis.
  const meeting: [
    number,
    number,
    number,
    number,
    IWalkLegCapsulesReadable,
  ][] = [];
  const first: [
    AutoMovieHumanoidBone,
    IAutoMovieVector3,
    IAutoMovieVector3,
  ][] = axes(one);
  const second: [
    AutoMovieHumanoidBone,
    IAutoMovieVector3,
    IAutoMovieVector3,
  ][] = axes(other);
  for (const [a, p0, p1] of first) {
    const apart: (otherFrom: IAutoMovieVector3, otherTo: IAutoMovieVector3) => number =
      prepareWalkLegCapsulesApart(p0, p1);
    for (const [b, q0, q1] of second) {
      const gap: number = apart(q0, q1);
      for (const [from, x, to, y] of [
        [0, a, 1, b],
        [1, b, 0, a],
      ] as const) {
        const i: number = index.get(x)!;
        const j: number = index.get(y)!;
        const pair: IWalkLegCapsulesReadable = prepared.readable(i, j);
        if (
          pair.probes.length > 0 &&
          gap <
            (pair.surface || !fits.get(x)!.line ? fits.get(x)!.radius : 0) +
              fits.get(y)!.radius
        )
          meeting.push([from, i, to, j, pair]);
      }
    }
  }
  if (meeting.length === 0) return 0;

  // Each meeting pair read as the audit reads it: every readable probe of
  // the first segment in each convex hull of the second, its depth the
  // least of its distances inside the hull's face planes, less its
  // reference; the deepest is kept.
  const legs: readonly IAutoMovieMotionHumanWalkLegClearance.ILeg[] = [
    one,
    other,
  ];
  const requested: readonly Set<AutoMovieHumanoidBone>[] = [
    new Set<AutoMovieHumanoidBone>(),
    new Set<AutoMovieHumanoidBone>(),
  ];
  for (const [from, i, to, j] of meeting) {
    requested[from]!.add(m.parts[i]!.bone);
    requested[to]!.add(m.parts[j]!.bone);
  }
  const segments: Map<number, IAutoMovieMotionHumanColliders.IPlaced>[] =
    legs.map(
      (
        leg: IAutoMovieMotionHumanWalkLegClearance.ILeg,
        which: number,
      ): Map<number, IAutoMovieMotionHumanColliders.IPlaced> =>
        new Map(
          prepared
            .placements(leg.side)(
              walkLegCapsulesBones(prepared, leg, requested[which]),
            )
            .map(
              (
                segment: IAutoMovieMotionHumanColliders.IPlaced,
              ): [number, IAutoMovieMotionHumanColliders.IPlaced] => [
                index.get(segment.bone)!,
                segment,
              ],
            ),
        ),
    );
  const depths: IAutoMovieEntry<IAutoMovieMotionHumanColliders.IPlaced["shapes"][number], (local: IAutoMovieVector3, floor: number) => number>[] = [];
  let worst: number = 0;
  for (const [from, i, to, j, pair] of meeting) {
    const a: IAutoMovieMotionHumanColliders.IPlaced = segments[from]!.get(i)!;
    const b: IAutoMovieMotionHumanColliders.IPlaced = segments[to]!.get(j)!;
    const relative: (probe: IAutoMovieVector3) => IAutoMovieVector3 =
      prepareWalkLegBindingRelative(a, b);

    // A probe outside the bounding sphere of the second segment's corners
    // lies outside every hull of it.
    const sphere: IAutoMovieMotionHumanAuditTangleModel.IPart = m.parts[j]!;
    for (let k: number = 0; k < pair.probes.length; k++) {
      const local: IAutoMovieVector3 = relative(pair.probes[k]!);
      if (
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(local, sphere.centre),
        ) >= sphere.radius
      )
        continue;
      for (const shape of b.shapes) {
        let inside:
          | ((local: IAutoMovieVector3, floor: number) => number)
          | undefined = depths.find((entry: IAutoMovieEntry<IAutoMovieMotionHumanColliders.IPlaced["shapes"][number], (local: IAutoMovieVector3, floor: number) => number>): boolean => entry.key === shape)?.value;
        if (inside === undefined) {
          inside = prepareWalkLegBindingInside(shape);
          {
const at: number = depths.findIndex((entry: IAutoMovieEntry<IAutoMovieMotionHumanColliders.IPlaced["shapes"][number], (local: IAutoMovieVector3, floor: number) => number>): boolean => entry.key === shape);
const next: IAutoMovieEntry<IAutoMovieMotionHumanColliders.IPlaced["shapes"][number], (local: IAutoMovieVector3, floor: number) => number> = { key: shape, value: inside };
if (at < 0) depths.push(next);
else depths[at] = next;
}
        }
        const depth: number = inside(
          local,
          Math.max(0, worst + pair.references[k]!),
        );
        if (depth > 0 && depth - pair.references[k]! > worst)
          worst = depth - pair.references[k]!;
      }
    }
  }
  return worst;
}
