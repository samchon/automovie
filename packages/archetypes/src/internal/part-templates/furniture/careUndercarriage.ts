import type { IBedInputs } from "../../bed-geometry/IBedInputs";
import type { IPartFixture } from "../mechanism/IPartFixture";
import type { IPartJoint } from "../mechanism/IPartJoint";
import type { IPartMechanism } from "../mechanism/IPartMechanism";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { braking } from "../mechanism/braking";
import { facing } from "../mechanism/facing";
import { following } from "../mechanism/following";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { wheelFixture } from "../mechanism/wheelFixture";

/** Each caster by its number: 1 and 3 on `+X`, 1 and 2 at the foot. */
const CASTERS = [
  [1, 1, 1],
  [2, -1, 1],
  [3, 1, -1],
  [4, -1, -1],
] as const;

/**
 * Four swivel casters under a chassis whose two columns raise the litter of a care bed.
 *
 * The outer stage of a column is fixed, its middle one goes half the way of the litter and its
 * inner one the whole of it. The channel `brake` holds every caster as it stands.
 *
 * @param build The sizes under the litter, metres.
 * @param size The height of the litter at rest and the overall length, metres.
 * @param track From the middle of the bed to a caster, metres.
 * @param under From the top of the litter down to the head of a column, metres.
 * @returns What is fixed to the floor, what the litter carries, its joint and all that moves.
 */
export function careUndercarriage(
  build: Omit<IBedInputs.ICareBuild, "mattressDensity">,
  size: Readonly<Record<"litter" | "overallLength", PartMeasure>>,
  track: PartMeasure,
  under: PartMeasure,
): Readonly<{
  fixed: Readonly<Record<string, IPartSolid>>;
  raised: Readonly<Record<string, IPartSolid>>;
  lift: IPartJoint;
  members: Readonly<Record<string, IPartMember>>;
  fixtures: Readonly<Record<string, IPartFixture>>;
  pairs: readonly (readonly [string, string])[];
  opposed: readonly string[];
  couplings: NonNullable<IPartMechanism["couplings"]>;
}> {
  const { litter, overallLength } = size;
  const radius: PartMeasure = times(0.5, build.caster);
  const underside: PartMeasure = plus(build.caster, build.casterRoom);
  const mountHeight: PartMeasure = times(build.casterMount, build.casterRoom);
  const mount: PartMeasure = minus(underside, mountHeight);
  const arm: PartMeasure = plus(times(0.5, build.casterWidth), build.casterArm);
  const plate: PartMeasure = plus(arm, build.casterArm);
  // A wheel trails outward at rest and ends where the frame does.
  const axle: PartMeasure = minus(times(0.5, overallLength), radius);
  const pivot: PartMeasure = minus(axle, build.casterTrail);
  const place: PartMeasure = times(build.columnPlace, overallLength);
  const side: PartMeasure = plus(track, times(0.5, build.casterWidth));
  const end: PartMeasure = plus(pivot, plate);
  const inner: PartMeasure = minus(side, build.chassis);
  const middle: PartMeasure = plus(underside, times(0.5, build.chassis));

  const stage: PartMeasure = minus(build.lowest, under, build.columnFloor);
  const raised: PartMeasure = minus(litter, build.lowest);
  /** One stage of both columns, this share of the way of the litter up at rest. */
  const column = (index: 0 | 1 | 2): Readonly<Record<string, IPartSolid>> => {
    const outer: PartMeasure = minus(build.column, times(index, plus(build.columnWall, build.columnPlay)));
    const foot: PartMeasure = plus(build.columnFloor, times(0.5, times(index, raised)));
    return {
      column: tubeSolid(
        "steel",
        [outer, index === 2 ? 0 : minus(outer, build.columnWall)],
        stage,
        [0, 0, 0],
        {
          copies: { head: [0, foot, times(-1, place)], foot: [0, foot, place] },
          ...heft(4),
        },
      ),
    };
  };
  const upward = (low: PartMeasure, high: PartMeasure): IPartJoint => ({
    type: "slide",
    at: [0, underside, 0],
    turn: facing("+y"),
    range: [low, high],
  });
  const down: PartMeasure = times(-1, raised);
  const up: PartMeasure = minus(build.highest, litter);

  const members: Record<string, IPartMember> = {
    liftStage: {
      joint: { ...upward(times(0.5, down), times(0.5, up)), drive: "follower" },
      solids: column(1),
    },
  };
  const fixtures: Record<string, IPartFixture> = {};
  for (const [key, x, z] of CASTERS) {
    const swivel: string = `caster${key}Swivel`;
    const inward: PartMeasure = times(x, minus(track, arm));
    members[swivel] = {
      joint: {
        type: "hinge",
        at: [times(x, track), underside, times(z, pivot)],
        turn: facing("+y", z === 1 ? "+z" : "-z"),
        range: "endless",
      },
      solids: {
        mount: tubeSolid(
          "steel",
          [plate, 0],
          mountHeight,
          [times(x, track), mount, times(z, pivot)],
          heft(0.3),
        ),
        fork: barSolid(
          "steel",
          [build.casterArm, 0],
          [inward, radius, times(z, axle)],
          [inward, mount, times(z, pivot)],
          heft(0.2),
        ),
      },
    };
    Object.assign(
      fixtures,
      wheelFixture({
        name: `caster${key}Roll`,
        on: swivel,
        centre: [times(x, track), radius, times(z, axle)],
        radius,
        width: build.casterWidth,
        kg: 0.8,
      }),
    );
  }
  return {
    fixed: {
      ...column(0),
      beam: boxSolid("steel", [build.chassis, build.chassis, times(2, end)], [0, 0, 0], {
        copies: {
          left: [minus(side, times(0.5, build.chassis)), middle, 0],
          right: [minus(times(0.5, build.chassis), side), middle, 0],
        },
        ...heft(8),
      }),
      // From each beam to the outer stage of a column.
      ...Object.fromEntries(
        (["Head", "Foot"] as const).flatMap((at) =>
          (["Left", "Right"] as const).map((hand) => {
            const z: PartMeasure = times(at === "Foot" ? 1 : -1, place);
            const [low, high]: readonly [PartMeasure, PartMeasure] =
              hand === "Left"
                ? [build.column, inner]
                : [times(-1, inner), times(-1, build.column)];
            return [
              `arm${at}${hand}`,
              blockSolid(
                "steel",
                [low, underside, minus(z, times(0.5, build.chassis))],
                [high, plus(underside, build.chassis), plus(z, times(0.5, build.chassis))],
                heft(1.5),
              ),
            ];
          }),
        ),
      ),
    },
    raised: column(2),
    lift: upward(down, up),
    members,
    fixtures,
    pairs: [
      ["caster1Swivel", "caster2Swivel"],
      ["caster3Swivel", "caster4Swivel"],
      ["caster1Roll", "caster2Roll"],
      ["caster3Roll", "caster4Roll"],
    ],
    opposed: CASTERS.map(([key]) => `caster${key}Swivel`),
    couplings: [
      following("liftStage", "lift", 0.5),
      ...CASTERS.flatMap(([key]) => [
        braking(`caster${key}Swivel`, "brake", 0),
        braking(`caster${key}Roll`, "brake", 0),
      ]),
    ],
  };
}
