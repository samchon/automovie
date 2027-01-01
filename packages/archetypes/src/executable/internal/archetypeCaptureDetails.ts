import { AutoMovieArchetypeBicycle } from "../../templates/vehicles/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeCanoePaddle } from "../../templates/vehicles/AutoMovieArchetypeCanoePaddle";
import { AutoMovieArchetypeUprightPiano } from "../../templates/music/AutoMovieArchetypeUprightPiano";
import { AutoMovieArchetypeBox } from "../../templates/props/AutoMovieArchetypeBox";
import { AutoMovieArchetypeHammer } from "../../templates/props/tool/AutoMovieArchetypeHammer";
import { AutoMovieArchetypeFeedingBottle } from "../../templates/props/AutoMovieArchetypeFeedingBottle";
import { AutoMovieArchetypeWall } from "../../templates/architecture/AutoMovieArchetypeWall";
import { BICYCLE_INPUTS } from "../cases/internal/BICYCLE_INPUTS";
import { INSTRUMENT_INPUTS } from "../cases/internal/INSTRUMENT_INPUTS";
import { AutoMovieArchetypeSeat } from "../../templates/furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeTable } from "../../templates/furniture/AutoMovieArchetypeTable";
import { AutoMovieArchetypeDrinkware } from "../../templates/props/AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypeShield } from "../../templates/weapons/AutoMovieArchetypeShield";
import { AutoMovieArchetypeQuadruped } from "../../templates/animals/AutoMovieArchetypeQuadruped";
import { QUADRUPED_INPUTS } from "../cases/internal/QUADRUPED_INPUTS";
import { AutoMovieArchetypeCrab } from "../../templates/animals/AutoMovieArchetypeCrab";
import { AutoMovieArchetypeSquid } from "../../templates/animals/AutoMovieArchetypeSquid";
import { AutoMovieArchetypeFrog } from "../../templates/animals/AutoMovieArchetypeFrog";
import { AutoMovieArchetypeMyriapod } from "../../templates/animals/AutoMovieArchetypeMyriapod";
import { AutoMovieArchetypeNematode } from "../../templates/animals/AutoMovieArchetypeNematode";
import { AutoMovieArchetypeSpider } from "../../templates/animals/AutoMovieArchetypeSpider";
import { AutoMovieArchetypeBird } from "../../templates/animals/AutoMovieArchetypeBird";
import { AutoMovieArchetypeFish } from "../../templates/animals/AutoMovieArchetypeFish";
import { AutoMovieArchetypeFoal } from "../../templates/animals/AutoMovieArchetypeFoal";
import { AutoMovieArchetypeTree } from "../../templates/nature/AutoMovieArchetypeTree";
import { AutoMovieArchetypeKayakPaddle } from "../../templates/vehicles/AutoMovieArchetypeKayakPaddle";
import { CHAIN_INPUTS } from "../cases/internal/CHAIN_INPUTS";
import type { IAutoMoviePartUse } from "@automovie/interface";

import type { IArchetypeCase } from "../cases/IArchetypeCase";
import { EQUID_INPUTS } from "../cases/internal/EQUID_INPUTS";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDog } from "../../templates/animals/AutoMovieArchetypeDog";
import { AutoMovieArchetypeEquid } from "../../templates/animals/AutoMovieArchetypeEquid";
import { AutoMovieArchetypeOx } from "../../templates/animals/AutoMovieArchetypeOx";
import { AutoMovieArchetypePackLoad } from "../../templates/animals/AutoMovieArchetypePackLoad";
import { fittingCaptureDetails } from "./fittingCaptureDetails";
import { landCaptureDetails } from "./landCaptureDetails";

type DetailOptions = Pick<IAutoMoviePartUse, "detail">;

interface ISpecimen {
  readonly create: (options: DetailOptions) => IAutoMoviePartUse;
  readonly state?: IArchetypeCase.IBase["state"];
}

/**
 * Pair the same specimen, seed and pose at both levels of detail.
 *
 * Only public two-layer templates supply specimens; the retired legacy model
 * declarations are no longer consulted.
 */
export function archetypeCaptureDetails(): Readonly<Record<string, ISpecimen>> {
  const withSeed = (
    part: Parameters<typeof AutoMovieArchetypePart.use>[0],
    options: DetailOptions,
    seed?: number,
  ): IAutoMoviePartUse =>
    AutoMovieArchetypePart.use(part, seed === undefined ? { ...options } : { ...options, seed });

  const tack = (kind: keyof typeof EQUID_INPUTS.equipment, size: "horse" | "pony" = "horse"): ISpecimen => ({
    create: (options) => {
      const { withersHeight, girth, mass, saddleBehind } = EQUID_INPUTS[size];
      return withSeed(AutoMovieArchetypeEquid.part({
        withersHeight, girth, massKg: mass, saddleBehind, tack: EQUID_INPUTS.equipment[kind],
      }), options, 17);
    },
  });

  const paired: Record<string, ISpecimen> = {
    ...landCaptureDetails(),
    ...fittingCaptureDetails(),
    AutoMovieArchetypePackLoad: {
      create: (options) => withSeed(
        AutoMovieArchetypePackLoad.part({
          length: 0.5, height: 0.3, thickness: 0.2, leftKg: 30, rightKg: null,
        }),
        options,
      ),
    },
    "AutoMovieArchetypeDog-collar": {
      create: (options) => withSeed(
        AutoMovieArchetypeDog.part({
          massKg: 23,
          collar: { width: 0.03, thickness: 0.005, leadLength: 1.2, leadRadius: 0.005 },
        }),
        options, 7,
      ),
    },
    "AutoMovieArchetypeOx-loaded": {
      create: (options) => {
        const hook = { radius: 0.01, opening: 0.06, depth: 0.08 };
        return withSeed(
          AutoMovieArchetypeOx.part({
            massKg: 450,
            equipment: {
              yoke: { width: 0.8, radius: 0.04, neckAt: 0.3, clearance: 0.01, hook },
              pack: { length: 0.5, width: 0.3, thickness: 0.06, railRadius: 0.02, clearance: 0.005, hook },
            },
          }),
          options,
        );
      },
    },
    "AutoMovieArchetypeEquid-double": tack("double"),
    "AutoMovieArchetypeEquid-sidesaddle": tack("sidesaddle"),
    "AutoMovieArchetypeEquid-surcingle": tack("surcingle"),
    "AutoMovieArchetypeEquid-harness": tack("harness"),
  };

  const add = (
    suffix: string, seed: number, build: () => IAutoMoviePartUse["part"], state?: ISpecimen["state"],
  ): void => {
    paired["AutoMovieArchetype" + suffix] = { create: (options) => withSeed(build(), options, seed), state };
  };
  add("Crab", 1, () => AutoMovieArchetypeCrab.part());
  add("Frog", 1, () => AutoMovieArchetypeFrog.part());
  add("Spider", 1, () => AutoMovieArchetypeSpider.part());
  add("Myriapod", 1, () => AutoMovieArchetypeMyriapod.part());
  add("Nematode", 1, () => AutoMovieArchetypeNematode.part());
  add("Squid", 1, () => AutoMovieArchetypeSquid.part());
  add("Foal", 11, () => AutoMovieArchetypeFoal.part());
  add("Tree-whiteOak-branched", 5, () => AutoMovieArchetypeTree.part({
    kind: "whiteOak", branches: 2, branchHeight: 2, branchGap: 0.75,
    branchLength: 2, branchDiameter: 0.14, divergence: 137.5, seatOut: 0.45, rupture: 57e6,
  }));
  add("Bicycle", 5, () => AutoMovieArchetypeBicycle.part({ ...BICYCLE_INPUTS, stem: 0.105 }));
  add("UprightPiano", 1, () => {
    const { mass, ...sizes } = INSTRUMENT_INPUTS.uprightPiano;
    return AutoMovieArchetypeUprightPiano.part({ ...sizes, kg: mass });
  });
  add("Box", 5, () => AutoMovieArchetypeBox.part({
    width: 0.62, height: 0.26, depth: 0.3, kg: 0.8, flaps: { board: 0.005, minorReach: 0.12 },
  }));
  add("Hammer", 3, () => AutoMovieArchetypeHammer.part({ length: 0.3302, gripDiameter: 0.035, kg: 0.675, headMass: 0.448 }));
  add("CanoePaddle", 1, () => AutoMovieArchetypeCanoePaddle.part({ gripSetback: 0.24 }));
  add("KayakPaddle-feathered", 1, () => AutoMovieArchetypeKayakPaddle.part({ length: 2.4, gripSpacing: 0.54 }), { feather: [90] });
  add("Wall-low", 11, () => AutoMovieArchetypeWall.part({ kind: "low", height: 0.8, length: 2, thickness: 0.3, mass: 600 }));
  add("FeedingBottle", 29, () => AutoMovieArchetypeFeedingBottle.part({
    height: 0.18, diameter: 0.06, teatLength: 0.03, teatDiameter: 0.016, kg: 0.22, teatMass: 0.012,
  }));
  for (const [name, wrist, shoulder] of [
    ["spread", 0, 0], ["folding", 45, 0], ["folded", 90, 0], ["downstroke", 90, -90],
  ] as const)
    add("Bird-" + name, 13, () => AutoMovieArchetypeBird.part({ length: 0.3, span: 0.67 }), {
      leftWrist: [wrist], rightWrist: [wrist], leftShoulder: [shoulder], rightShoulder: [shoulder],
    });
  for (const turn of [0, 45])
    add(turn ? "Fish-turn" : "Fish-straight", 13, () => AutoMovieArchetypeFish.part(CHAIN_INPUTS.fish), {
      segment1: [turn], leftPectoral: [turn], rightPectoral: [-turn],
    });
  paired.AutoMovieArchetypeEquid = tack("saddle");
  for (const [pose, tilt] of [["raised", -30], ["lowered", 15]] as const)
    paired["AutoMovieArchetypeEquid-" + pose] = { ...tack("saddle"), state: { head: [tilt, 0, 0] } };
  for (const size of ["horse", "pony"] as const)
    for (const [pose, flexion] of [["extended", -20], ["flexed", 20]] as const)
      paired[`AutoMovieArchetypeEquid-${size}-${pose}`] = {
        ...tack("saddle", size),
        state: {
          leftForePastern: [flexion, 0, 0], rightForePastern: [flexion, 0, 0],
          leftHindPastern: [flexion, 0, 0], rightHindPastern: [flexion, 0, 0],
        },
      };
  for (const [seed, params] of Object.values(QUADRUPED_INPUTS).entries())
    add("Quadruped-" + params.kind, seed, () => AutoMovieArchetypeQuadruped.part({
      ...params, ...("mass" in params ? { massKg: params.mass } : {}),
    }));
  for (const params of [
    { kind: "buckler" }, { kind: "round", diameter: 0.82, kg: 4.2 }, { kind: "strapped", diameter: 0.82, kg: 0.45 },
  ] as const) add("Shield-" + params.kind, 1, () => AutoMovieArchetypeShield.part(params));
  for (const params of [
    { kind: "dining", mass: 5, seatWidth: 0.39 },
    { kind: "office", mass: 15, seatWidth: 0.48, recline: 25 },
    { kind: "sofa", places: 3, mass: 20, seatWidth: 0.63 },
    { kind: "stool", mass: 3, seatWidth: 0.32 },
  ] as const)
    add("Seat-" + params.kind, 17, () => AutoMovieArchetypeSeat.part(params));
  for (const params of [
    { kind: "dining", length: 1.1, depth: 0.74, mass: 32 },
    { kind: "counter", length: 2.4, depth: 0.65, mass: 70 },
    { kind: "altar", length: 1.8, depth: 0.83, mass: 145 },
  ] as const)
    add("Table-" + params.kind, 21, () => AutoMovieArchetypeTable.part(params));
  for (const params of [
    { kind: "mug", mass: 0.31, diameter: 0.09 },
    { kind: "wineGlass", mass: 0.19, baseDiameter: 0.07 },
    { kind: "waterBottle", mass: 0.024, diameter: 0.068, fill: 0.5, fullContents: 0.5 },
  ] as const)
    add("Drinkware-" + params.kind, 33, () => AutoMovieArchetypeDrinkware.part(params));
  return paired;
}
