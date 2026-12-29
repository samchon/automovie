import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeBicycle as Bicycle } from "../../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { builtCount } from "../../authored-measures/builtCount";
import { quotient } from "../../authored-measures/quotient";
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
import { product } from "../mechanism/product";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { turning } from "../mechanism/turning";

/** The fewest arms of a chainring. */
const ARMS: number = 1;

/**
 * The chainring on the crank, the sprocket on the rear wheel, and a closed-course chain whose
 * links advance by one pitch for each tooth of the chainring as the crank turns.
 *
 * @param gear The gear that the chain lies on.
 * @param build How the drive is made.
 * @param bracket The middle of the chainring.
 * @param axle The middle of the sprocket.
 * @param chainstay The way between both.
 */
export function bicycleChain(
  gear: Bicycle.IGear,
  build: Bicycle.IChain,
  bracket: PartPoint,
  axle: PartPoint,
  chainstay: PartMeasure,
): Readonly<{
  counts: Readonly<Record<"arms", IStatedCount>>;
  driving: Readonly<Record<string, IPartSolid>>;
  driven: Readonly<Record<string, IPartSolid>>;
  fixture: IPartFixture;
}> {
  // A wheel of so many teeth has about that many pitches round it.
  const ring: number = (gear.chainring * build.pitch) / (2 * Math.PI);
  const sprocket: number = (gear.sprocket * build.pitch) / (2 * Math.PI);
  const across = facing("+x");
  const plate = (at: PartPoint, outer: number, inner: number): IPartSolid =>
    tubeSolid("steel", [outer, inner], build.plate, [minus(at[0], 0.5 * build.plate), at[1], at[2]], {
      turn: across,
    });
  // How far the way from the sprocket to the chainring climbs, and how far either straight run of
  // the chain leans from it, degrees.
  const climb: PartMeasure = {
    function: "asin",
    of: quotient(minus(bracket[1], axle[1]), chainstay),
  };
  const lean: PartMeasure = { function: "asin", of: quotient(ring - sprocket, chainstay) };
  const run = { length: product(chainstay, { function: "cos", of: lean }) };
  const behind = { radius: sprocket, turn: minus(90, lean) };
  const start: PartPoint = [
    axle[0],
    minus(axle[1], product(sprocket, { function: "sin", of: climb })),
    minus(axle[2], product(sprocket, { function: "cos", of: climb })),
  ];

  // One link oriented with pin-to-pin pitch along course +Z and width along course -Y.
  const linkPart: IAutoMoviePartAssembly = A.assemble({
    base: "mount",
    uses: {
      mount: A.use(
        A.frame({
          origin: { frame: { xyz: [0, 0, 0], xyzw: facing("+z", "+x") }, accepts: "support" },
        }),
      ),
      body: A.use(
        A.leaf({
          element: {
            shape: {
              type: "extrusion",
              outer: ([1, -1] as const).flatMap((sign) => [
                {
                  center: { x: 0, y: (sign * build.pitch) / 2 },
                  radii: { x: build.link, y: build.link },
                  from: sign > 0 ? 0 : 180,
                  to: sign > 0 ? 180 : 360,
                  segments: 6,
                },
                { x: -sign * build.waist * build.link, y: 0 },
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
    joins: { link: A.fixed(A.ref("mount", "origin"), A.ref("body", "origin")) },
  });

  const coursePart: IAutoMoviePartAssembly = A.assemble({
    base: "anchor",
    uses: {
      anchor: A.use(
        A.frame({
          base: { frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY }, accepts: "base" },
          axis: { frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY }, accepts: "support" },
        }),
      ),
      driver: A.use(
        A.frame({
          base: { frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY }, accepts: "base" },
        }),
      ),
      link: A.use(linkPart, {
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
          travels: { by: "drive", step: 360 / gear.chainring, closed: true },
        },
      }),
    },
    joins: {
      drive: A.hinge(A.ref("anchor", "axis"), A.ref("driver", "base"), "endless", {
        drive: "follower",
      }),
    },
    ports: { base: A.ref("anchor", "base") },
    controls: { drive: { joint: "drive" } },
  });

  const arms: number = builtCount(build.arms, ARMS);
  return {
    counts: {
      arms: { count: build.arms, least: ARMS, reason: "An arm holds the chainring to the crank." },
    },
    driving: {
      chainring: plate(bracket, ring, build.ring * ring),
      ...Object.fromEntries(
        Array.from({ length: arms }, (_, arm): [string, IPartSolid] => [
          `chainringArm${arm}`,
          tubeSolid("steel", [build.link, 0], build.reach * ring, bracket, {
            turn: tilted("x", (360 * arm) / arms),
          }),
        ]),
      ),
    },
    driven: { sprocket: plate(axle, sprocket, 0) },
    fixture: {
      part: coursePart,
      by: { at: start, turn: turning("x", times(-1, climb), facing("+x", "+z")) },
      controls: { chainDrive: "drive" },
    },
  };
}
