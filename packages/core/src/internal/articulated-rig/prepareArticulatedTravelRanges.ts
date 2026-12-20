import type {
  IAutoMovieAngleRange,
  IAutoMovieArticulatedRig,
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

type IArticulatedJoint = SharedKinematics.IArticulatedJoint;
type IArticulatedRigBinding<Link extends string> = SharedKinematics.IArticulatedRigBinding<Link>;
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
const couplingOrder = SharedKinematics.couplingOrder;
const prepareArticulatedRigBinding = SharedKinematics.prepareArticulatedRigBinding;
import { prepareCouplingRange } from "./prepareCouplingRange";
const prepareInvertCoupling = SharedKinematics.prepareInvertCoupling;

/**
 * Prepare the values a rig's one-axis joints take while some of them move.
 *
 * The couplings resolve as `prepareResolveTravels` resolves one pose: a
 * reversible follower turns into its leader's range, then every follower reads
 * its leader's. A reversible coupling is monotone, so its inverse carries the
 * ends of a range. A crank's slider past its stroke reads its leader at the end
 * of the stroke.
 *
 * @param rig A rig `prepareArticulatedRig` admits.
 * @returns The reader of every one-axis joint's range from the driven joints'
 *   ranges, in the order they are driven. An undriven joint stands at 0.
 * @throws {RangeError} For a malformed rig or coupling.
 */
export function prepareArticulatedTravelRanges<Bone extends string>(
  rig: IAutoMovieArticulatedRig<Bone>,
): (
  driven: ReadonlyMap<Bone, IAutoMovieAngleRange>,
) => ReadonlyMap<Bone, IAutoMovieAngleRange> {
  const { ordered, bones, places }: IArticulatedRigBinding<Bone> =
    prepareArticulatedRigBinding(rig);
  const { resolution, leaders } = couplingOrder(ordered, places);
  const followers: Map<
    number,
    {
      readonly range: (leader: IAutoMovieAngleRange) => IAutoMovieAngleRange;
      readonly lead: ((follower: IAutoMovieAngleRange) => IAutoMovieAngleRange) | null;
    }
  > = new Map();
  for (const at of resolution) {
    const joint: IArticulatedJoint = ordered[at]!.joint;
    if (joint.type === "fixed" || joint.type === "spherical") continue;
    const { coupling }: typeof joint = joint;
    if (coupling === null) continue;
    const range: (leader: IAutoMovieAngleRange) => IAutoMovieAngleRange =
      prepareCouplingRange(coupling);
    const invert: ReturnType<typeof prepareInvertCoupling> | null =
      coupling.reversible === true ? prepareInvertCoupling(coupling) : null;
    const stroke: IAutoMovieAngleRange = range({ min: -Infinity, max: Infinity });
    followers.set(at, {
      range,
      lead:
        invert === null
          ? null
          : ({ min, max }: IAutoMovieAngleRange): IAutoMovieAngleRange => {
              const ends: number[] = [min, max].map((value: number): number => {
                const read: IAutoMovieResult<number, IAutoMovieConstraintError, null> =
                  invert(Math.max(stroke.min, Math.min(value, stroke.max)));
                // The stroke's own ends are the dead centres the inverse admits.
                if (!read.success) throw new RangeError(read.errors[0]!.reason);
                return read.value;
              });
              return { min: Math.min(...ends), max: Math.max(...ends) };
            },
    });
  }
  return (
    driven: ReadonlyMap<Bone, IAutoMovieAngleRange>,
  ): ReadonlyMap<Bone, IAutoMovieAngleRange> => {
    const given: Map<number, IAutoMovieAngleRange> = new Map();
    for (const [bone, range] of driven) given.set(places.get(bone)!, range);
    for (const [bone, range] of driven) {
      const at: number = places.get(bone)!;
      const lead = followers.get(at)?.lead;
      if (lead !== undefined && lead !== null) given.set(leaders[at]!, lead(range));
    }
    const ranges: Map<Bone, IAutoMovieAngleRange> = new Map();
    for (const at of resolution)
      ranges.set(
        bones[at]!,
        followers.get(at)?.range(ranges.get(bones[leaders[at]!]!)!) ??
          given.get(at) ?? { min: 0, max: 0 },
      );
    return ranges;
  };
}
