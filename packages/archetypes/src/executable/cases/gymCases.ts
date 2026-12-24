import { GYM_INPUTS } from "./internal/GYM_INPUTS";
import { AutoMovieArchetypeBalanceBeam } from "../../models/gym/AutoMovieArchetypeBalanceBeam";
import { AutoMovieArchetypeBalancePole } from "../../models/gym/AutoMovieArchetypeBalancePole";
import { AutoMovieArchetypeBarbell } from "../../models/gym/AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeBattleRope } from "../../models/gym/AutoMovieArchetypeBattleRope";
import { AutoMovieArchetypeBench } from "../../models/gym/AutoMovieArchetypeBench";
import { AutoMovieArchetypeCableMachine } from "../../models/gym/AutoMovieArchetypeCableMachine";
import { AutoMovieArchetypeClimbingRope } from "../../models/gym/AutoMovieArchetypeClimbingRope";
import { AutoMovieArchetypeCurlBar } from "../../models/gym/AutoMovieArchetypeCurlBar";
import { AutoMovieArchetypeDumbbell } from "../../models/gym/AutoMovieArchetypeDumbbell";
import { AutoMovieArchetypeExerciseBall } from "../../models/gym/AutoMovieArchetypeExerciseBall";
import { AutoMovieArchetypeExerciseBike } from "../../models/gym/AutoMovieArchetypeExerciseBike";
import { AutoMovieArchetypeExerciseMat } from "../../models/gym/AutoMovieArchetypeExerciseMat";
import { AutoMovieArchetypeFloorSlider } from "../../models/gym/AutoMovieArchetypeFloorSlider";
import { AutoMovieArchetypeFoamRoller } from "../../models/gym/AutoMovieArchetypeFoamRoller";
import { AutoMovieArchetypeHeavyBag } from "../../models/gym/AutoMovieArchetypeHeavyBag";
import { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { AutoMovieArchetypeJumpRopeHandle } from "../../models/gym/AutoMovieArchetypeJumpRopeHandle";
import { AutoMovieArchetypeKettlebell } from "../../models/gym/AutoMovieArchetypeKettlebell";
import { AutoMovieArchetypeLandmine } from "../../models/gym/AutoMovieArchetypeLandmine";
import { AutoMovieArchetypeLegPress } from "../../models/gym/AutoMovieArchetypeLegPress";
import { AutoMovieArchetypeLeverMachine } from "../../models/gym/AutoMovieArchetypeLeverMachine";
import { AutoMovieArchetypeParallelBars } from "../../models/gym/AutoMovieArchetypeParallelBars";
import { AutoMovieArchetypePullUpBar } from "../../models/gym/AutoMovieArchetypePullUpBar";
import { AutoMovieArchetypeRack } from "../../models/gym/AutoMovieArchetypeRack";
import { AutoMovieArchetypeResistanceBand } from "../../models/gym/AutoMovieArchetypeResistanceBand";
import { AutoMovieArchetypeRhythmicBall } from "../../models/gym/AutoMovieArchetypeRhythmicBall";
import { AutoMovieArchetypeRing } from "../../models/gym/AutoMovieArchetypeRing";
import { AutoMovieArchetypeRowingMachine } from "../../models/gym/AutoMovieArchetypeRowingMachine";
import { AutoMovieArchetypeSled } from "../../models/gym/AutoMovieArchetypeSled";
import { AutoMovieArchetypeSpringboard } from "../../models/gym/AutoMovieArchetypeSpringboard";
import { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";
import { AutoMovieArchetypeStilt } from "../../models/gym/AutoMovieArchetypeStilt";
import { AutoMovieArchetypeSuspensionTrainer } from "../../models/gym/AutoMovieArchetypeSuspensionTrainer";
import { AutoMovieArchetypeTightrope } from "../../models/gym/AutoMovieArchetypeTightrope";
import { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { AutoMovieArchetypeTrapBar } from "../../models/gym/AutoMovieArchetypeTrapBar";
import { AutoMovieArchetypeWeightPlate } from "../../models/gym/AutoMovieArchetypeWeightPlate";
import { AutoMovieArchetypeWoodenDummy } from "../../models/gym/AutoMovieArchetypeWoodenDummy";
import { AutoMovieArchetypeWristRoller } from "../../models/gym/AutoMovieArchetypeWristRoller";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

const FLOOR: IArchetypePromise = {
  name: "the model stands on the floor",
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: null, align: { y: "min" } },
    along: "y",
  },
  equals: 0,
  within: 1e-9,
};

function dimension(id: string): IArchetypePromise.Bound {
  return { read: { type: "dimension", id } };
}

function scaled(id: string, times: number): IArchetypePromise.Bound {
  return { read: { type: "dimension", id }, times };
}

function spans(
  along: "x" | "y" | "z",
  id: string,
  parts?: readonly string[],
): IArchetypePromise {
  return {
    name: `the model spans its ${id} along ${along}`,
    read: { type: "extent", along, ...(parts ? { parts } : {}) },
    equals: dimension(id),
    within: 1e-9,
  };
}

/** The room along X between two posts, the one toward -X first. */
function between(right: string, left: string, id: string): IArchetypePromise {
  return {
    name: `the two posts stand their ${id} apart`,
    read: {
      type: "distance",
      from: { parts: [right], align: { x: "max" } },
      to: { parts: [left], align: { x: "min" } },
      along: "x",
    },
    equals: dimension(id),
    within: 1e-9,
  };
}

function atHeight(site: string, bound: IArchetypePromise.Bound): IArchetypePromise {
  return {
    name: `the ${site} stands at its stated height`,
    read: { type: "distance", from: { at: {} }, to: { site }, along: "y" },
    equals: bound,
    within: 1e-9,
  };
}

function faces(site: string, to: "x" | "y" | "z"): IArchetypePromise {
  return {
    name: `the ${site} faces along ${to}`,
    read: { type: "angle", from: { site, axis: "y" }, to },
    equals: 0,
    within: 1e-6,
  };
}

/** The load-bearing gym equipment's cases. */
export const gymCases: Readonly<Record<string, IArchetypeCase>> = {
  "gym-barbell-loaded": {
    create: () =>
      AutoMovieArchetypeBarbell.create({ location: { file: "src/executable/cases/gymCases.ts", line: 85, column: 40 }, ...GYM_INPUTS.barbell, kind: "mens", load: 12.5, stack: 0.065, disc: 0.45 }, 3),
    promises: [
      {
        name: "the bar and both loads weigh together 20 kg and 2 x 12.5 kg",
        read: { type: "mass" },
        equals: 45,
        within: 1e-9,
      },
    ],
  },
  "gym-barbell-womens-bare": {
    create: () =>
      AutoMovieArchetypeBarbell.create({ location: { file: "src/executable/cases/gymCases.ts", line: 97, column: 40 }, ...GYM_INPUTS.barbell, kind: "womens", load: 0 }, 3),
    promises: [
      {
        name: "the bare bar weighs 15 kg",
        read: { type: "mass" },
        equals: 15,
        within: 1e-9,
      },
    ],
  },
  "gym-barbell-grip": {
    create: () =>
      AutoMovieArchetypeBarbell.create({ location: { file: "src/executable/cases/gymCases.ts", line: 109, column: 40 }, ...GYM_INPUTS.barbell, kind: "mens", grip: 0.8 }, 3),
    promises: [
      {
        name: "the shaft piece the left hand closes on is centred on that hand",
        read: {
          type: "distance",
          from: { site: "gripLeft" },
          to: { parts: ["shaft-grip-left"] },
          along: "x",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the shaft piece the right hand closes on is centred on that hand",
        read: {
          type: "distance",
          from: { site: "gripRight" },
          to: { parts: ["shaft-grip-right"] },
          along: "x",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "gym-barbell-heaviest-side": {
    create: () =>
      AutoMovieArchetypeBarbell.create({ location: { file: "src/executable/cases/gymCases.ts", line: 137, column: 40 }, ...GYM_INPUTS.barbell, kind: "mens", load: 100, stack: 0.27, disc: 0.45 }, 3),
    promises: [
      {
        name: "the discs end on the sleeve, never past its end",
        read: {
          type: "distance",
          from: { parts: ["discs-left"], align: { x: "max" } },
          to: { parts: ["sleeve-left"], align: { x: "max" } },
          along: "x",
        },
        least: 0,
      },
    ],
  },
  "gym-bench-flat": {
    create: () => AutoMovieArchetypeBench.create({ location: { file: "src/executable/cases/gymCases.ts", line: 152, column: 50 }, ...GYM_INPUTS.bench }, 7),
    promises: [
      {
        name: "a leg stands on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leg-left-front"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "a leg reaches the pad's underside",
        read: { type: "gap", from: ["leg-left-front"], to: ["pad"] },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "gym-bench-adjustable": {
    create: () => AutoMovieArchetypeBench.create({ location: { file: "src/executable/cases/gymCases.ts", line: 174, column: 50 }, ...GYM_INPUTS.adjustableBench }),
    promises: [
      FLOOR,
      atHeight("surface", dimension("height")),
      atHeight("seat", dimension("height")),
      spans("z", "back", ["back-pad"]),
      spans("z", "seat", ["seat-pad"]),
      {
        name: "the footprint is the 1.46 m its maker states",
        read: { type: "extent", along: "z", parts: ["foot-front", "foot-rear", "spine"] },
        equals: 1.46,
        within: 1e-9,
      },
      {
        name: "the back rises to 85 degrees",
        read: { type: "size", site: "backAngle", of: "travel" },
        equals: dimension("incline"),
      },
    ],
  },
  "gym-weight-plate": {
    create: () => AutoMovieArchetypeWeightPlate.create({ location: { file: "src/executable/cases/gymCases.ts", line: 198, column: 56 }, ...GYM_INPUTS.weightPlate }),
    promises: [
      FLOOR,
      spans("y", "diameter"),
      spans("z", "thickness"),
      atHeight("bore", scaled("diameter", 0.5)),
      { name: "the plate weighs what it states", read: { type: "mass" }, equals: dimension("mass"), within: 1e-9 },
      faces("bore", "z"),
      faces("next", "z"),
    ],
  },
  "gym-weight-plate-openings": {
    create: () => AutoMovieArchetypeWeightPlate.create({ location: { file: "src/executable/cases/gymCases.ts", line: 210, column: 56 }, ...GYM_INPUTS.gripPlate }),
    promises: [FLOOR, spans("y", "diameter"), spans("z", "thickness")],
  },
  "gym-band-loop": {
    create: () => AutoMovieArchetypeResistanceBand.create({ location: { file: "src/executable/cases/gymCases.ts", line: 215, column: 59 }, ...GYM_INPUTS.resistanceBand.loop }),
    promises: [
      spans("x", "width", ["bend-near", "bend-far"]),
      {
        name: "the two ends lie the band's length apart",
        read: { type: "distance", from: { site: "near" }, to: { site: "far" }, along: "z" },
        equals: dimension("length"),
        within: 1e-9,
      },
      faces("tread", "y"),
    ],
  },
  "gym-band-tube": {
    create: () => AutoMovieArchetypeResistanceBand.create({ location: { file: "src/executable/cases/gymCases.ts", line: 229, column: 59 }, ...GYM_INPUTS.resistanceBand.tube }),
    promises: [
      {
        name: "the handles hang clear of the tube on both sides",
        read: { type: "distance", from: { at: {} }, to: { site: "leftGrip" }, along: "x" },
        least: scaled("length", 0.5),
      },
      faces("tread", "y"),
    ],
  },
  "gym-cable-crossover": {
    create: () => AutoMovieArchetypeCableMachine.create({ location: { file: "src/executable/cases/gymCases.ts", line: 243, column: 57 }, ...GYM_INPUTS.cableMachine.crossover }),
    promises: [
      FLOOR,
      spans("y", "height"),
      {
        name: "the two columns stand as wide as their maker states",
        read: { type: "extent", along: "x" },
        equals: 3.81,
        within: 1e-9,
      },
      {
        name: "the left handle is taken from the user's side",
        read: { type: "angle", from: { site: "leftGrip", axis: "y" }, to: "z" },
        equals: 180,
        within: 1e-6,
      },
    ],
  },
  "gym-cable-pulldown": {
    create: () => AutoMovieArchetypeCableMachine.create({ location: { file: "src/executable/cases/gymCases.ts", line: 260, column: 57 }, ...GYM_INPUTS.cableMachine.pulldown }),
    promises: [
      FLOOR,
      spans("y", "height"),
      spans("x", "width", ["foot-front", "foot-rear"]),
      atHeight("seat", dimension("seatHeight")),
      faces("seat", "y"),
    ],
  },
  "gym-cable-row": {
    create: () => AutoMovieArchetypeCableMachine.create({ location: { file: "src/executable/cases/gymCases.ts", line: 271, column: 57 }, ...GYM_INPUTS.cableMachine.row }),
    promises: [FLOOR, spans("y", "height"), atHeight("seat", dimension("seatHeight")), faces("seat", "y")],
  },
  "gym-stability-ball": {
    create: () => AutoMovieArchetypeExerciseBall.create({ location: { file: "src/executable/cases/gymCases.ts", line: 274, column: 57 }, ...GYM_INPUTS.exerciseBall.stability }),
    promises: [FLOOR, spans("y", "diameter"), atHeight("seat", dimension("diameter")), faces("seat", "y")],
  },
  "gym-medicine-ball": {
    create: () => AutoMovieArchetypeExerciseBall.create({ location: { file: "src/executable/cases/gymCases.ts", line: 278, column: 57 }, ...GYM_INPUTS.exerciseBall.medicine }),
    promises: [FLOOR, spans("x", "diameter"), atHeight("grip", scaled("diameter", 0.5)), faces("leftGrip", "x")],
  },
  "gym-foam-roller": {
    create: () => AutoMovieArchetypeFoamRoller.create({ location: { file: "src/executable/cases/gymCases.ts", line: 282, column: 55 }, ...GYM_INPUTS.foamRoller.solid }),
    promises: [FLOOR, spans("x", "length"), atHeight("top", dimension("diameter")), faces("top", "y")],
  },
  "gym-floor-slider": {
    create: () => AutoMovieArchetypeFloorSlider.create({ location: { file: "src/executable/cases/gymCases.ts", line: 286, column: 56 }, ...GYM_INPUTS.floorSlider }),
    promises: [FLOOR, spans("y", "thickness"), atHeight("tread", dimension("thickness")), faces("tread", "y")],
  },
  "gym-suspension-trainer": {
    create: () => AutoMovieArchetypeSuspensionTrainer.create({ location: { file: "src/executable/cases/gymCases.ts", line: 293, column: 62 }, ...GYM_INPUTS.suspensionTrainer }),
    promises: [
      atHeight("hang", dimension("height")),
      {
        name: "the handles hang as far apart as stated",
        read: { type: "distance", from: { site: "rightGrip" }, to: { site: "leftGrip" }, along: "x" },
        equals: dimension("spread"),
        within: 1e-9,
      },
      faces("leftCradle", "y"),
    ],
  },
  "gym-battle-rope": {
    create: () => AutoMovieArchetypeBattleRope.create({ location: { file: "src/executable/cases/gymCases.ts", line: 306, column: 55 }, ...GYM_INPUTS.battleRope }),
    promises: [
      atHeight("anchor", dimension("height")),
      atHeight("leftGrip", scaled("handleDiameter", 0.5)),
      {
        name: "the handles lie as far apart as stated",
        read: { type: "distance", from: { site: "rightGrip" }, to: { site: "leftGrip" }, along: "x" },
        equals: dimension("spread"),
        within: 1e-9,
      },
    ],
  },
  "gym-wrist-roller": {
    create: () => AutoMovieArchetypeWristRoller.create({ location: { file: "src/executable/cases/gymCases.ts", line: 319, column: 56 }, ...GYM_INPUTS.wristRoller }),
    promises: [
      spans("x", "length"),
      {
        name: "the clip rises by the strap's whole way",
        read: { type: "size", site: "raise", of: "travel" },
        equals: dimension("rise"),
        within: 1e-9,
      },
    ],
  },
  "gym-curl-bar": {
    create: () => AutoMovieArchetypeCurlBar.create({ location: { file: "src/executable/cases/gymCases.ts", line: 334, column: 52 }, ...GYM_INPUTS.curlBar }),
    promises: [
      spans("x", "length"),
      { name: "the bare bar weighs what it states", read: { type: "mass" }, equals: dimension("mass"), within: 1e-9 },
      faces("sleeveLeft", "x"),
    ],
  },
  "gym-trap-bar": {
    create: () => AutoMovieArchetypeTrapBar.create({ location: { file: "src/executable/cases/gymCases.ts", line: 342, column: 52 }, ...GYM_INPUTS.trapBar }),
    promises: [
      spans("x", "length"),
      {
        name: "the handles stand as far apart as stated",
        read: { type: "distance", from: { site: "rightGrip" }, to: { site: "leftGrip" }, along: "x" },
        equals: dimension("spacing"),
        within: 1e-9,
      },
      atHeight("leftHighGrip", dimension("raise")),
    ],
  },
  "gym-landmine": {
    create: () => AutoMovieArchetypeLandmine.create({ location: { file: "src/executable/cases/gymCases.ts", line: 355, column: 53 }, ...GYM_INPUTS.landmine }),
    promises: [FLOOR, atHeight("sleeve", dimension("pivot")), faces("sleeve", "z")],
  },
  "gym-leg-press": {
    create: () => AutoMovieArchetypeLegPress.create({ location: { file: "src/executable/cases/gymCases.ts", line: 360, column: 53 }, ...GYM_INPUTS.legPress }),
    promises: [
      FLOOR,
      atHeight("seat", dimension("seatHeight")),
      { name: "the bare machine weighs what it states", read: { type: "mass" }, equals: dimension("mass"), within: 1e-9 },
    ],
  },
  "gym-lever-machine-extension": {
    create: () => AutoMovieArchetypeLeverMachine.create({ location: { file: "src/executable/cases/gymCases.ts", line: 369, column: 57 }, ...GYM_INPUTS.leverMachine.extension }),
    promises: [
      FLOOR,
      atHeight("seat", dimension("seatHeight")),
      { name: "the machine weighs what it states", read: { type: "mass" }, equals: dimension("mass"), within: 1e-9 },
    ],
  },
  "gym-lever-machine-chest-press": {
    create: () => AutoMovieArchetypeLeverMachine.create({ location: { file: "src/executable/cases/gymCases.ts", line: 377, column: 57 }, ...GYM_INPUTS.leverMachine.chestPress }),
    promises: [FLOOR, atHeight("seat", dimension("seatHeight"))],
  },
  "gym-dumbbell-light": {
    create: () =>
      AutoMovieArchetypeDumbbell.create(
        { location: { file: "src/executable/cases/gymCases.ts", line: 176, column: 9 }, ...GYM_INPUTS.dumbbell, handle: 0.14, diameter: 0.034, mass: 1 },
        1,
      ),
    promises: [
      {
        name: "a head is never thinner than the handle",
        read: { type: "extent", parts: ["head-left"], along: "z" },
        least: { read: { type: "extent", parts: ["handle"], along: "z" } },
      },
      {
        name: "each head carries half the mass the handle leaves",
        read: { type: "mass", parts: ["head-left"] },
        equals: {
          read: { type: "mass" },
          times: 0.5,
          plus: { read: { type: "mass", parts: ["handle"] }, times: -0.5 },
        },
        within: 1e-9,
      },
      {
        name: "the left head starts at the handle's +X end",
        read: {
          type: "distance",
          from: { parts: ["handle"], align: { x: "max" } },
          to: { parts: ["head-left"], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the right head starts at the handle's -X end",
        read: {
          type: "distance",
          from: { parts: ["handle"], align: { x: "min" } },
          to: { parts: ["head-right"], align: { x: "max" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "gym-kettlebell": {
    create: () => AutoMovieArchetypeKettlebell.create({ location: { file: "src/executable/cases/gymCases.ts", line: 220, column: 55 }, ...GYM_INPUTS.kettlebell }, 4),
    promises: [
      {
        name: "the bell's body rests on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["body"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the handle tops at the bell's height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["handle"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-12,
      },
    ],
  },
  "gym-balance-beam": {
    create: () => AutoMovieArchetypeBalanceBeam.create({ location: { file: "src/executable/cases/gymCases.ts", line: 247, column: 19 },  ...GYM_INPUTS.balanceBeam }, 1),
    promises: [
      FLOOR,
      spans("y", "height"),
      spans("z", "length"),
      atHeight("surface", dimension("height")),
      spans("x", "sectionWidth", ["beam"]),
      spans("y", "sectionDepth", ["beam"]),
      {
        name: "the walked surface is the beam's top width",
        read: { type: "size", site: "surface", of: "width" },
        equals: dimension("width"),
        within: 1e-9,
      },
      ...(["front", "back"] as const).flatMap((name): IArchetypePromise[] => [
        {
          name: `the ${name} foot stands on the floor`,
          read: {
            type: "distance",
            from: { at: {} },
            to: { parts: [`foot-${name}`], align: { y: "min" } },
            along: "y",
          },
          equals: 0,
          within: 1e-9,
        },
        {
          name: `the ${name} stand rises from its foot to the beam's underside`,
          read: {
            type: "distance",
            from: { parts: [`foot-${name}`], align: { y: "max" } },
            to: { parts: ["beam"], align: { y: "min" } },
            along: "y",
          },
          equals: {
            read: { type: "extent", along: "y", parts: [`stand-${name}`] },
          },
          within: 1e-9,
        },
      ]),
    ],
  },
  "gym-balance-pole": {
    create: () => AutoMovieArchetypeBalancePole.create({ location: { file: "src/executable/cases/gymCases.ts", line: 290, column: 19 },  ...GYM_INPUTS.balancePole }, 1),
    promises: [
      spans("x", "length"),
      {
        name: "the two grips stand their grip apart about the middle",
        read: {
          type: "distance",
          from: { site: "rightGrip" },
          to: { site: "leftGrip" },
          along: "x",
        },
        equals: dimension("grip"),
        within: 1e-9,
      },
      {
        name: "the left grip stands at the pole's +X half",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "leftGrip" },
          along: "x",
        },
        equals: scaled("grip", 0.5),
        within: 1e-9,
      },
    ],
  },
  "gym-climbing-rope": {
    create: () => AutoMovieArchetypeClimbingRope.create({ location: { file: "src/executable/cases/gymCases.ts", line: 318, column: 19 },  ...GYM_INPUTS.climbingRope }, 1),
    promises: [
      {
        name: "the rope hangs from its anchor to its free end below",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: dimension("anchor"),
        within: 1e-9,
      },
      {
        name: "the free end hangs its length below the anchor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "anchor" },
          plus: { read: { type: "dimension", id: "length" }, times: -1 },
        },
        within: 1e-9,
      },
      atHeight("line", {
        read: { type: "dimension", id: "anchor" },
        plus: { read: { type: "dimension", id: "length" }, times: -0.5 },
      }),
      {
        name: "the line's +X points up the rope to the anchor",
        read: { type: "angle", from: { site: "line", axis: "x" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "gym-exercise-bike": {
    create: () => AutoMovieArchetypeExerciseBike.create({ location: { file: "src/executable/cases/gymCases.ts", line: 358, column: 19 }, ...GYM_INPUTS.bike }, 1),
    promises: [
      FLOOR,
      atHeight("saddle", dimension("saddleHeight")),
      atHeight("leftGrip", dimension("handlebarHeight")),
      atHeight("rightGrip", dimension("handlebarHeight")),
    ],
  },
  "gym-exercise-mat-yoga": {
    create: () => AutoMovieArchetypeExerciseMat.create({ location: { file: "src/executable/cases/gymCases.ts", line: 367, column: 19 },  kind: "yoga" }, 1),
    promises: [
      FLOOR,
      spans("x", "width"),
      spans("y", "thickness"),
      spans("z", "length"),
      atHeight("surface", dimension("thickness")),
    ],
  },
  "gym-heavy-bag": {
    create: () => AutoMovieArchetypeHeavyBag.create({ location: { file: "src/executable/cases/gymCases.ts", line: 377, column: 19 },  ...GYM_INPUTS.heavyBag }, 1),
    promises: [
      {
        name: "the bag hangs from its hook at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "hook" },
        },
        equals: 0,
        within: 1e-9,
      },
      spans("y", "height"),
      {
        name: "the bag hangs below its hook",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" }, times: -1 },
        within: 1e-9,
      },
      {
        name: "the struck target sits at the bag's middle height and faces +Z",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "target" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" }, times: -0.5 },
        within: 1e-9,
      },
      faces("target", "z"),
    ],
  },
  "gym-jump-rope": {
    create: () => AutoMovieArchetypeJumpRope.create({ location: { file: "src/executable/cases/gymCases.ts", line: 416, column: 19 }, ...GYM_INPUTS.rope }, 1),
    promises: [
      FLOOR,
      {
        name: "the cord and two handles lie along X from end to end",
        read: { type: "extent", along: "x" },
        equals: {
          read: { type: "dimension", id: "length" },
          plus: { read: { type: "dimension", id: "handleLength" }, times: 2 },
        },
        within: 1e-9,
      },
      {
        name: "the left grip lies on the +X side and the right on the -X side",
        read: {
          type: "distance",
          from: { site: "rightGrip" },
          to: { site: "leftGrip" },
          along: "x",
        },
        least: 0.01,
      },
    ],
  },
  "gym-jump-rope-handle": {
    create: () => AutoMovieArchetypeJumpRopeHandle.create({ location: { file: "src/executable/cases/gymCases.ts", line: 441, column: 19 }, handle: "SR-1", mass: 0.06 }, 1),
    promises: [
      spans("z", "handleLength"),
      {
        name: "the cord socket stands at the positive Z tip",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "cordSocket" },
          along: "z",
        },
        equals: scaled("handleLength", 0.5),
        within: 1e-9,
      },
      faces("cordSocket", "z"),
    ],
  },
  "gym-parallel-bars": {
    create: () => AutoMovieArchetypeParallelBars.create({ location: { file: "src/executable/cases/gymCases.ts", line: 459, column: 19 }, ...GYM_INPUTS.parallel.parallelBars }, 1),
    promises: [
      FLOOR,
      spans("z", "length"),
      {
        name: "the bar axes stand their spacing apart across X",
        read: {
          type: "distance",
          from: { site: "barRight" },
          to: { site: "barLeft" },
          along: "x",
        },
        equals: dimension("spacing"),
        within: 1e-9,
      },
      atHeight("barLeft", dimension("height")),
    ],
  },
  "gym-pull-up-bar": {
    create: () => AutoMovieArchetypePullUpBar.create({ location: { file: "src/executable/cases/gymCases.ts", line: 478, column: 54 }, ...GYM_INPUTS.pullUpBar.gym }, 1),
    promises: [
      FLOOR,
      between("upright-right", "upright-left", "length"),
      atHeight("bar", dimension("height")),
    ],
  },
  "gym-rhythmic-ball": {
    create: () => AutoMovieArchetypeRhythmicBall.create({ location: { file: "src/executable/cases/gymCases.ts", line: 486, column: 19 },  ...GYM_INPUTS.rhythmic }, 1),
    promises: [
      FLOOR,
      spans("x", "diameter"),
      spans("y", "diameter"),
      atHeight("grip", scaled("diameter", 0.5)),
      {
        name: "the palm site rests at the lower pole",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "palm" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "gym-ring": {
    create: () => AutoMovieArchetypeRing.create({ location: { file: "src/executable/cases/gymCases.ts", line: 506, column: 19 },  ...GYM_INPUTS.ring }, 1),
    promises: [
      FLOOR,
      atHeight("canvas", dimension("platform")),
      {
        name: "the canvas spans the ring's size square",
        read: { type: "size", site: "canvas", of: "width" },
        equals: dimension("size"),
        within: 1e-9,
      },
      {
        name: "the top ropes ride their height above the canvas",
        read: {
          type: "distance",
          from: { site: "canvas" },
          to: { site: "northRope" },
          along: "y",
        },
        equals: dimension("topRope"),
        within: 1e-9,
      },
    ],
  },
  "gym-rowing-machine": {
    create: () => AutoMovieArchetypeRowingMachine.create({ location: { file: "src/executable/cases/gymCases.ts", line: 530, column: 19 }, ...GYM_INPUTS.rower }, 1),
    promises: [
      FLOOR,
      atHeight("seat", dimension("seatHeight")),
      spans("z", "length"),
      {
        name: "the left foot plate lies on the +X side of the right foot plate",
        read: {
          type: "distance",
          from: { site: "rightFoot" },
          to: { site: "leftFoot" },
          along: "x",
        },
        least: 0.01,
      },
      {
        name: "the left and right grips stand half a handle apart about its middle",
        read: {
          type: "distance",
          from: { site: "rightGrip" },
          to: { site: "leftGrip" },
          along: "x",
        },
        equals: scaled("handleWidth", 0.5),
        within: 1e-9,
      },
    ],
  },
  "gym-sled": {
    create: () => AutoMovieArchetypeSled.create({ location: { file: "src/executable/cases/gymCases.ts", line: 559, column: 19 },  ...GYM_INPUTS.sled }, 1),
    promises: [
      FLOOR,
      spans("z", "length"),
      spans("x", "width"),
      {
        name: "the pole handles stand their spacing apart",
        read: {
          type: "distance",
          from: { site: "right" },
          to: { site: "left" },
          along: "x",
        },
        equals: dimension("spacing"),
        within: 1e-9,
      },
      spans("y", "height"),
    ],
  },
  "gym-springboard": {
    create: () => AutoMovieArchetypeSpringboard.create({ location: { file: "src/executable/cases/gymCases.ts", line: 579, column: 19 },  ...GYM_INPUTS.springboard }, 1),
    promises: [
      FLOOR,
      spans("x", "width"),
      spans("z", "length"),
      atHeight("surface", dimension("height")),
    ],
  },
  "gym-still-rings": {
    create: () => AutoMovieArchetypeStillRings.create({ location: { file: "src/executable/cases/gymCases.ts", line: 588, column: 19 },  ...GYM_INPUTS.rings }, 1),
    promises: [
      FLOOR,
      {
        name: "the pivots hang on the beam half the spacing from the middle",
        read: {
          type: "distance",
          from: { site: "rightPivot" },
          to: { site: "leftPivot" },
          along: "x",
        },
        equals: dimension("spacing"),
        within: 1e-9,
      },
      {
        name: "the pivot's +Y hinge axis lies across along X",
        read: { type: "angle", from: { site: "leftPivot", axis: "y" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the left grip closes round the ring's diameter",
        read: { type: "size", site: "leftGrip", of: "aperture" },
        equals: dimension("diameter"),
        within: 1e-9,
      },
      {
        name: "the right grip closes round the ring's diameter",
        read: { type: "size", site: "rightGrip", of: "aperture" },
        equals: dimension("diameter"),
        within: 1e-9,
      },
    ],
  },
  "gym-stilt": {
    create: () => AutoMovieArchetypeStilt.create({ location: { file: "src/executable/cases/gymCases.ts", line: 623, column: 19 },  ...GYM_INPUTS.stilt }, 1),
    promises: [
      FLOOR,
      spans("z", "length"),
      atHeight("foot", dimension("height")),
      {
        name: "the tip meets the floor at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "tip" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "gym-tightrope-low-and-long": {
    create: () => AutoMovieArchetypeTightrope.create({ location: { file: "src/executable/cases/gymCases.ts", line: 642, column: 19 }, ...GYM_INPUTS.tightrope, height: 0.4, span: 12, overhang: 0.2 }, 1),
    promises: [
      FLOOR,
      between("post-right", "post-left", "span"),
      atHeight("bar", dimension("height")),
    ],
  },
  "gym-tightrope": {
    create: () => AutoMovieArchetypeTightrope.create({ location: { file: "src/executable/cases/gymCases.ts", line: 642, column: 19 },  ...GYM_INPUTS.tightrope }, 1),
    promises: [
      FLOOR,
      between("post-right", "post-left", "span"),
      atHeight("bar", dimension("height")),
      {
        name: "the wire is centred on the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["wire"], align: { x: "center" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the wire runs into the left post as far as its axis",
        read: {
          type: "distance",
          from: { parts: ["post-left"], align: { x: "center" } },
          to: { parts: ["wire"], align: { x: "max" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the wire runs into the right post as far as its axis",
        read: {
          type: "distance",
          from: { parts: ["post-right"], align: { x: "center" } },
          to: { parts: ["wire"], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      ...(["post-left", "post-right"] as const).flatMap(
        (post): IArchetypePromise[] => [
          {
            name: `the ${post} stands on the floor`,
            read: {
              type: "distance",
              from: { at: {} },
              to: { parts: [post], align: { y: "min" } },
              along: "y",
            },
            equals: 0,
            within: 1e-9,
          },
          {
            name: `the ${post} rises above the wire`,
            read: {
              type: "distance",
              from: { at: {} },
              to: { parts: [post], align: { y: "max" } },
              along: "y",
            },
            least: {
              read: {
                type: "distance",
                from: { at: {} },
                to: { parts: ["wire"], align: { y: "max" } },
                along: "y",
              },
            },
          },
        ],
      ),
      {
        name: "the bar is walked over the whole span",
        read: { type: "size", site: "bar", of: "length" },
        equals: dimension("span"),
        within: 1e-9,
      },
    ],
  },
  "gym-trampoline": {
    create: () => AutoMovieArchetypeTrampoline.create({ location: { file: "src/executable/cases/gymCases.ts", line: 735, column: 19 },  ...GYM_INPUTS.trampoline }, 1),
    promises: [
      FLOOR,
      spans("x", "width", ["bed"]),
      spans("z", "length", ["bed"]),
      atHeight("bed", dimension("height")),
    ],
  },
  "gym-wooden-dummy": {
    create: () => AutoMovieArchetypeWoodenDummy.create({ location: { file: "src/executable/cases/gymCases.ts", line: 744, column: 19 },  ...GYM_INPUTS.woodenDummy }, 1),
    promises: [
      FLOOR,
      spans("y", "height", ["trunk"]),
      {
        name: "the upper arms sit at or above the shoulder height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "armLeft" },
          along: "y",
        },
        least: dimension("shoulder"),
      },
      faces("trunk", "z"),
    ],
  },
  "gym-rack-squat": {
    create: () => AutoMovieArchetypeRack.create({
      location: { file: "src/executable/cases/gymCases.ts", line: 762, column: 19 },
      ...GYM_INPUTS.rack, pin: 12,
    }, 1),
    promises: [
      {
        name: "the bar's axis rests at the stated rest height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "rest" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "rest" } },
        within: 1e-12,
      },
      {
        name: "an upright stands on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["upright-left"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the hooks reach toward the lifter at -Z, past the uprights' front",
        read: {
          type: "distance",
          from: { parts: ["upright-left"], align: { z: "min" } },
          to: { parts: ["hook-left"], align: { z: "min" } },
          along: "z",
        },
        most: 0,
      },
    ],
  },
};
