import type { IAutoMovieModelDraw, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeBicycle } from "../../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { scaled } from "../../authored-measures/scaled";
import { pitchRadius } from "../../vehicle-structures/pitchRadius";
import type { IStatedCount } from "../IStatedCount";
import { PART_FRAMES } from "../PART_FRAMES";
import type { IPartFixture } from "../mechanism/IPartFixture";
import type { IPartSolid } from "../mechanism/IPartSolid";
import { MATERIAL_FINISH } from "../mechanism/MATERIAL_FINISH";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { facing } from "../mechanism/facing";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { barSolid } from "../mechanism/barSolid";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { turning } from "../mechanism/turning";

/** The fewest arms of a chainring. */
const ARMS: number = 1;

/**
 * The chainring on the crank, the sprocket on the rear wheel, and a closed-course chain whose
 * links advance by one pitch for each tooth of the chainring as the crank turns.
 *
 * Its bindings, units and laws join the draw of the frame, which has `stayLength` from the sprocket
 * to the chainring, `bracketDrop` up to it and `rearRun` back from it.
 *
 * @param gear The gear that the chain lies on.
 * @param build How the drive is made.
 * @param bracket The middle of the chainring.
 * @param axle The middle of the sprocket.
 */
export function bicycleChain(
  gear: AutoMovieArchetypeBicycle.IGear,
  build: AutoMovieArchetypeBicycle.IChain,
  bracket: PartPoint,
  axle: PartPoint,
): Readonly<{
  counts: Readonly<Record<"arms", IStatedCount>>;
  driving: Readonly<Record<string, IPartSolid>>;
  driven: Readonly<Record<string, IPartSolid>>;
  fixture: IPartFixture;
  bindings: Readonly<Record<string, PartMeasure>>;
}> &
  Pick<IAutoMovieModelDraw<string>, "units" | "laws"> {
  const ring = pitchRadius(gear.chainring, build.pitch);
  const sprocket = pitchRadius(gear.sprocket, build.pitch);
  const across = facing("+x");
  const plate = (at: PartPoint, outer: PartMeasure, inner: PartMeasure): IPartSolid =>
    tubeSolid("steel", [outer, inner], build.plate, [minus(at[0], times(0.5, build.plate)), at[1], at[2]], {
      turn: across,
    });
  const lean: PartMeasure = { dimension: "chainLean" };
  const run = { length: { dimension: "chainRun" } };
  const behind = { radius: sprocket, turn: minus(90, lean) };
  // The place of the sprocket farthest from the chainring.
  const start: PartPoint = [
    axle[0],
    minus(axle[1], { dimension: "chainBackRise" }),
    minus(axle[2], { dimension: "chainBackRun" }),
  ];

  // One link oriented with pin-to-pin pitch along course +Z and width along course -Y.
  const linkPart: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "mount",
    uses: {
      mount: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          origin: { frame: { xyz: [0, 0, 0], type: "facing", ...facing("+z", "+x") }, accepts: "support" },
        }),
      ),
      body: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: {
            shape: {
              type: "extrusion",
              outer: ([1, -1] as const).flatMap((sign) => [
                {
                  center: { x: 0, y: times(times(0.5, sign), build.pitch) },
                  radii: { x: build.link, y: build.link },
                  from: sign > 0 ? 0 : 180,
                  to: sign > 0 ? 180 : 360,
                  segments: 6,
                },
                { x: times(-sign, times(build.waist, build.link)), y: 0 },
              ]),
              depth: build.width,
            },
            material: "steel",
            ...MATERIAL_FINISH.steel,
            weight: { type: "drawing" },
          },
          ports: {
            origin: { frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY }, accepts: "base" },
          },
        }),
      ),
    },
    joins: { link: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "origin"), AutoMovieArchetypePart.ref("body", "origin")) },
  });

  const coursePart: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "anchor",
    uses: {
      anchor: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          base: { frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY }, accepts: "base" },
          axis: { frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY }, accepts: "support" },
        }),
      ),
      driver: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          base: { frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY }, accepts: "base" },
        }),
      ),
      link: AutoMovieArchetypePart.use(linkPart, {
        course: {
          shape: {
            type: "path",
            closed: true,
            link: build.pitch,
            pieces: [
              behind,
              run,
              { radius: ring, turn: plus(180, times(2, lean)) },
              run,
              behind,
            ],
          },
          spacing: { most: build.pitch },
          travels: { by: "drive", step: { operator: "/", left: 360, right: gear.chainring }, closed: true },
        },
      }),
    },
    joins: {
      drive: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("anchor", "axis"), AutoMovieArchetypePart.ref("driver", "base"), "endless", {
        drive: "follower",
      }),
    },
    ports: { base: AutoMovieArchetypePart.ref("anchor", "base") },
    controls: { drive: { joint: "drive" } },
  });

  return {
    counts: {
      arms: { count: build.arms, least: ARMS, reason: "An arm holds the chainring to the crank." },
    },
    driving: {
      chainring: plate(bracket, ring, times(build.ring, ring)),
      chainringArm: {
        ...barSolid("steel", [build.link, 0], [0, 0, 0], [times(build.reach, ring), 0, 0]),
        at: bracket,
        turn: facing("+x", "+y"),
        course: { shape: { type: "circle" }, count: build.arms, least: ARMS, first: 0 },
      },
    },
    driven: { sprocket: plate(axle, sprocket, 0) },
    fixture: {
      part: coursePart,
      by: {
        at: start,
        turn: turning("x", times(-1, { dimension: "chainClimb" }), facing("+x", "+z")),
      },
      controls: { chainDrive: "drive" },
    },
    bindings: { chainStep: minus(ring, sprocket), sprocketRadius: sprocket },
    units: {
      chainStep: "m", sprocketRadius: "m", chainRun: "m", chainLean: "degrees",
      stayRun: "m", chainClimb: "degrees", chainBackRise: "m", chainBackRun: "m",
    },
    laws: {
      // Either straight run touches both wheels, square to their radii.
      chainRun: { type: "offset", distance: "stayLength", perpendicular: "chainStep", sense: "positive" },
      chainLean: { type: "inclination", rise: "chainStep", run: "chainRun" },
      stayRun: scaled(-1, { dimension: "rearRun" }),
      chainClimb: { type: "inclination", rise: "bracketDrop", run: "stayRun" },
      chainBackRise: { type: "projection", length: "sprocketRadius", angle: "chainClimb", axis: "across" },
      chainBackRun: { type: "projection", length: "sprocketRadius", angle: "chainClimb", axis: "along" },
    },
  };
}
