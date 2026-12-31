import { GYM_INPUTS } from "./internal/GYM_INPUTS";
import { AutoMovieArchetypeBalanceBeam } from "../../templates/gym/AutoMovieArchetypeBalanceBeam";
import { AutoMovieArchetypeBalancePole } from "../../templates/gym/AutoMovieArchetypeBalancePole";
import { AutoMovieArchetypeBarbell } from "../../templates/gym/AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeSleeve } from "../../templates/gym/AutoMovieArchetypeSleeve";
import { AutoMovieArchetypeBattleRope } from "../../templates/gym/AutoMovieArchetypeBattleRope";
import { AutoMovieArchetypeBench } from "../../templates/gym/AutoMovieArchetypeBench";
import { AutoMovieArchetypeCableMachine } from "../../templates/gym/AutoMovieArchetypeCableMachine";
import { AutoMovieArchetypeClimbingRope } from "../../templates/gym/AutoMovieArchetypeClimbingRope";
import { AutoMovieArchetypeCurlBar } from "../../templates/gym/AutoMovieArchetypeCurlBar";
import { AutoMovieArchetypeDumbbell } from "../../templates/gym/AutoMovieArchetypeDumbbell";
import { AutoMovieArchetypeExerciseBall } from "../../templates/gym/AutoMovieArchetypeExerciseBall";
import { AutoMovieArchetypeExerciseBike } from "../../templates/gym/AutoMovieArchetypeExerciseBike";
import { AutoMovieArchetypeExerciseMat } from "../../templates/gym/AutoMovieArchetypeExerciseMat";
import { AutoMovieArchetypeFloorSlider } from "../../templates/gym/AutoMovieArchetypeFloorSlider";
import { AutoMovieArchetypeFoamRoller } from "../../templates/gym/AutoMovieArchetypeFoamRoller";
import { AutoMovieArchetypeHeavyBag } from "../../templates/gym/AutoMovieArchetypeHeavyBag";
import { AutoMovieArchetypeJumpRope } from "../../templates/gym/AutoMovieArchetypeJumpRope";
import { AutoMovieArchetypeJumpRopeHandle } from "../../templates/gym/AutoMovieArchetypeJumpRopeHandle";
import { AutoMovieArchetypeKettlebell } from "../../templates/gym/AutoMovieArchetypeKettlebell";
import { AutoMovieArchetypeLandmine } from "../../templates/gym/AutoMovieArchetypeLandmine";
import { AutoMovieArchetypeLegPress } from "../../templates/gym/AutoMovieArchetypeLegPress";
import { AutoMovieArchetypeLeverMachine } from "../../templates/gym/AutoMovieArchetypeLeverMachine";
import { AutoMovieArchetypeParallelBars } from "../../templates/gym/AutoMovieArchetypeParallelBars";
import { AutoMovieArchetypePullUpBar } from "../../templates/gym/AutoMovieArchetypePullUpBar";
import { AutoMovieArchetypeRack } from "../../templates/gym/AutoMovieArchetypeRack";
import { AutoMovieArchetypeResistanceBand } from "../../templates/gym/AutoMovieArchetypeResistanceBand";
import { AutoMovieArchetypeRhythmicBall } from "../../templates/gym/AutoMovieArchetypeRhythmicBall";
import { AutoMovieArchetypeRing } from "../../templates/gym/AutoMovieArchetypeRing";
import { AutoMovieArchetypeRowingMachine } from "../../templates/gym/AutoMovieArchetypeRowingMachine";
import { AutoMovieArchetypeSled } from "../../templates/gym/AutoMovieArchetypeSled";
import { AutoMovieArchetypeSpringboard } from "../../templates/gym/AutoMovieArchetypeSpringboard";
import { AutoMovieArchetypeStillRings } from "../../templates/gym/AutoMovieArchetypeStillRings";
import { AutoMovieArchetypeStilt } from "../../templates/gym/AutoMovieArchetypeStilt";
import { AutoMovieArchetypeSuspensionTrainer } from "../../templates/gym/AutoMovieArchetypeSuspensionTrainer";
import { AutoMovieArchetypeTightrope } from "../../templates/gym/AutoMovieArchetypeTightrope";
import { AutoMovieArchetypeTrampoline } from "../../templates/gym/AutoMovieArchetypeTrampoline";
import { AutoMovieArchetypeTrapBar } from "../../templates/gym/AutoMovieArchetypeTrapBar";
import { AutoMovieArchetypeWeightPlate } from "../../templates/gym/AutoMovieArchetypeWeightPlate";
import { AutoMovieArchetypeWoodenDummy } from "../../templates/gym/AutoMovieArchetypeWoodenDummy";
import { AutoMovieArchetypeWristRoller } from "../../templates/gym/AutoMovieArchetypeWristRoller";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { asPartCase } from "./internal/asPartCase";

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
    create: () => {
      const plate = {
        key: "plate",
        part: AutoMovieArchetypeSleeve.plate({
          outerDiameter: 0.45,
          boreDiameter: 0.0504,
          thickness: 0.065,
          kg: 12.5,
        }),
      };
      return asPartCase("case", AutoMovieArchetypeBarbell.part({
        kind: "mens",
        hand: GYM_INPUTS.barbell.hand,
        grip: GYM_INPUTS.barbell.grip,
        leftPlates: [plate],
        rightPlates: [plate],
      }), { seed: 3 });
    },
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
      asPartCase("case", AutoMovieArchetypeBarbell.part({
        kind: "womens",
        hand: GYM_INPUTS.barbell.hand,
        grip: GYM_INPUTS.barbell.grip,
      }), { seed: 3 }),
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
      asPartCase("case", AutoMovieArchetypeBarbell.part({
        kind: "mens",
        hand: GYM_INPUTS.barbell.hand,
        grip: 0.8,
      }), { seed: 3 }),
    promises: [
      {
        name: "the left hand is half of the grip from the shaft's middle",
        read: {
          type: "distance",
          from: { parts: ["shaft"] },
          to: { site: "leftGrip" },
          along: "x",
        },
        equals: 0.4,
        within: 1e-12,
      },
      {
        name: "the right hand is half of the grip from the shaft's middle",
        read: {
          type: "distance",
          from: { site: "rightGrip" },
          to: { parts: ["shaft"] },
          along: "x",
        },
        equals: 0.4,
        within: 1e-12,
      },
    ],
  },
  "gym-barbell-heaviest-side": {
    create: () => {
      const plate = {
        key: "plate",
        part: AutoMovieArchetypeSleeve.plate({
          outerDiameter: 0.45,
          boreDiameter: 0.0504,
          thickness: 0.27,
          kg: 100,
        }),
      };
      return asPartCase("case", AutoMovieArchetypeBarbell.part({
        kind: "mens",
        hand: GYM_INPUTS.barbell.hand,
        grip: GYM_INPUTS.barbell.grip,
        leftPlates: [plate],
        rightPlates: [plate],
      }), { seed: 3 });
    },
    promises: [
      {
        name: "the discs end on the sleeve, never past its end",
        read: {
          type: "distance",
          from: { parts: ["leftSleeve/plate"], align: { x: "max" } },
          to: { parts: ["leftSleeve/body"], align: { x: "max" } },
          along: "x",
        },
        least: 0,
      },
    ],
  },
  "gym-bench-flat": {
    create: () => asPartCase("case", AutoMovieArchetypeBench.part({ ...GYM_INPUTS.bench, massKg: GYM_INPUTS.bench.mass }), { seed: 7 }),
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
    create: () => {
      const { mass, padMass, prop: _prop, propFoot: _propFoot, ...rest } = GYM_INPUTS.adjustableBench;
      return asPartCase("case", AutoMovieArchetypeBench.part({ ...rest, massKg: mass, padKg: padMass }), { seed: 1 });
    },
    promises: [
      FLOOR,
      atHeight("top", dimension("height")),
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
    create: () => AutoMovieArchetypeWeightPlate.part({ ...GYM_INPUTS.weightPlate, massKg: GYM_INPUTS.weightPlate.mass }),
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
    create: () => AutoMovieArchetypeWeightPlate.part({ ...GYM_INPUTS.gripPlate, massKg: GYM_INPUTS.gripPlate.mass }),
    promises: [FLOOR, spans("y", "diameter"), spans("z", "thickness")],
  },
  "gym-band-loop": {
    create: () => {
      const { mass, ...rest } = GYM_INPUTS.resistanceBand.loop;
      return asPartCase("case", AutoMovieArchetypeResistanceBand.part({ kind: "loop", ...rest, massKg: mass }), { seed: 1 });
    },
    promises: [
      spans("x", "width", ["bendNear", "bendFar"]),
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
    create: () => {
      const { mass, ...rest } = GYM_INPUTS.resistanceBand.tube;
      return asPartCase("case", AutoMovieArchetypeResistanceBand.part({ kind: "tube", ...rest, massKg: mass }), { seed: 1 });
    },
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
    create: () => AutoMovieArchetypeCableMachine.part({ ...GYM_INPUTS.cableMachine.crossover, massKg: GYM_INPUTS.cableMachine.crossover.mass }),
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
    create: () => AutoMovieArchetypeCableMachine.part({ ...GYM_INPUTS.cableMachine.pulldown, massKg: GYM_INPUTS.cableMachine.pulldown.mass }),
    promises: [
      FLOOR,
      spans("y", "height"),
      spans("x", "width", ["foot-front", "foot-rear"]),
      atHeight("seat", dimension("seatHeight")),
      faces("seat", "y"),
    ],
  },
  "gym-cable-row": {
    create: () => AutoMovieArchetypeCableMachine.part({ ...GYM_INPUTS.cableMachine.row, massKg: GYM_INPUTS.cableMachine.row.mass }),
    promises: [FLOOR, spans("y", "height"), atHeight("seat", dimension("seatHeight")), faces("seat", "y")],
  },
  "gym-stability-ball": {
    create: () => AutoMovieArchetypeExerciseBall.part({ ...GYM_INPUTS.exerciseBall.stability, massKg: GYM_INPUTS.exerciseBall.stability.mass }),
    promises: [FLOOR, spans("y", "diameter"), atHeight("seat", dimension("diameter")), faces("seat", "y")],
  },
  "gym-medicine-ball": {
    create: () => AutoMovieArchetypeExerciseBall.part({ ...GYM_INPUTS.exerciseBall.medicine, massKg: GYM_INPUTS.exerciseBall.medicine.mass }),
    promises: [FLOOR, spans("x", "diameter"), atHeight("grip", scaled("diameter", 0.5)), faces("leftGrip", "x")],
  },
  "gym-foam-roller": {
    create: () => AutoMovieArchetypeFoamRoller.part({ ...GYM_INPUTS.foamRoller.solid, massKg: GYM_INPUTS.foamRoller.solid.mass }),
    promises: [FLOOR, spans("x", "length"), atHeight("top", dimension("diameter")), faces("top", "y")],
  },
  "gym-floor-slider": {
    create: () => AutoMovieArchetypeFloorSlider.part({ ...GYM_INPUTS.floorSlider, massKg: GYM_INPUTS.floorSlider.mass }),
    promises: [FLOOR, spans("y", "thickness"), atHeight("tread", dimension("thickness")), faces("tread", "y")],
  },
  "gym-suspension-trainer": {
    create: () => AutoMovieArchetypeSuspensionTrainer.part({ ...GYM_INPUTS.suspensionTrainer, massKg: GYM_INPUTS.suspensionTrainer.mass }),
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
    create: () => AutoMovieArchetypeBattleRope.part({ ...GYM_INPUTS.battleRope, massKg: GYM_INPUTS.battleRope.mass }),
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
    create: () => AutoMovieArchetypeWristRoller.part({ ...GYM_INPUTS.wristRoller, massKg: GYM_INPUTS.wristRoller.mass }),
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
    create: () => AutoMovieArchetypeCurlBar.part({ ...GYM_INPUTS.curlBar, massKg: GYM_INPUTS.curlBar.mass }),
    promises: [
      spans("x", "length"),
      { name: "the bare bar weighs what it states", read: { type: "mass" }, equals: dimension("mass"), within: 1e-9 },
      faces("leftSleeveMount", "x"),
    ],
  },
  "gym-trap-bar": {
    create: () => AutoMovieArchetypeTrapBar.part({ ...GYM_INPUTS.trapBar, massKg: GYM_INPUTS.trapBar.mass }),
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
    create: () => AutoMovieArchetypeLandmine.part({ ...GYM_INPUTS.landmine, massKg: GYM_INPUTS.landmine.mass }),
    promises: [FLOOR, atHeight("sleeve", dimension("pivot")), faces("sleeve", "z")],
  },
  "gym-leg-press": {
    create: () => AutoMovieArchetypeLegPress.part({ ...GYM_INPUTS.legPress, massKg: GYM_INPUTS.legPress.mass }),
    promises: [
      FLOOR,
      atHeight("seat", dimension("seatHeight")),
      { name: "the bare machine weighs what it states", read: { type: "mass" }, equals: dimension("mass"), within: 1e-9 },
    ],
  },
  "gym-lever-machine-extension": {
    create: () => AutoMovieArchetypeLeverMachine.part({ ...GYM_INPUTS.leverMachine.extension, massKg: GYM_INPUTS.leverMachine.extension.mass }),
    promises: [
      FLOOR,
      atHeight("seat", dimension("seatHeight")),
      { name: "the machine weighs what it states", read: { type: "mass" }, equals: dimension("mass"), within: 1e-9 },
    ],
  },
  "gym-lever-machine-chest-press": {
    create: () => AutoMovieArchetypeLeverMachine.part({ ...GYM_INPUTS.leverMachine.chestPress, massKg: GYM_INPUTS.leverMachine.chestPress.mass }),
    promises: [FLOOR, atHeight("seat", dimension("seatHeight"))],
  },
  "gym-dumbbell-light": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeDumbbell.part({
        handle: 0.14,
        diameter: 0.034,
        // At 1 kg in steel (7850 kg/m^3), the 0.14 x 0.034 m handle takes 0.999935 kg; squat = 0.8 clamps heads to handle diameter.
        headDiameter: 0.034,
        headWidth: 0.0136,
        massKg: 1,
      }), { seed: 1 }),
    promises: [
      {
        name: "a head is never thinner than the handle",
        read: { type: "extent", parts: ["leftHead"], along: "z" },
        least: { read: { type: "extent", parts: ["handle"], along: "z" } },
      },
      {
        name: "each head carries half the mass the handle leaves",
        read: { type: "mass", parts: ["leftHead"] },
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
          to: { parts: ["leftHead"], align: { x: "min" } },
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
          to: { parts: ["rightHead"], align: { x: "max" } },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "gym-kettlebell": {
    create: () => asPartCase("case", AutoMovieArchetypeKettlebell.part({ ...GYM_INPUTS.kettlebell }), { seed: 4 }),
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
    create: () => asPartCase("case", AutoMovieArchetypeBalanceBeam.part({ massKg: GYM_INPUTS.balanceBeam.mass }), { seed: 1 }),
    promises: [
      FLOOR,
      spans("y", "height"),
      spans("z", "length"),
      atHeight("top", dimension("height")),
      spans("x", "sectionWidth", ["beam"]),
      spans("y", "sectionDepth", ["beam"]),
      {
        name: "the walked surface is the beam's top width",
        read: { type: "size", site: "top", of: "width" },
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
    create: () => asPartCase("case", AutoMovieArchetypeBalancePole.part({ ...GYM_INPUTS.balancePole, massKg: GYM_INPUTS.balancePole.mass }), { seed: 1 }),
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
    create: () => asPartCase("case", AutoMovieArchetypeClimbingRope.part({ ...GYM_INPUTS.climbingRope, massKg: GYM_INPUTS.climbingRope.mass }), { seed: 1 }),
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
    create: () => asPartCase("case", AutoMovieArchetypeExerciseBike.part({ ...GYM_INPUTS.bike }), { seed: 1 }),
    promises: [
      FLOOR,
      atHeight("seat", dimension("saddleHeight")),
      atHeight("leftGrip", dimension("handlebarHeight")),
      atHeight("rightGrip", dimension("handlebarHeight")),
    ],
  },
  "gym-exercise-mat-yoga": {
    create: () => asPartCase("case", AutoMovieArchetypeExerciseMat.part({ kind: "yoga" }), { seed: 1 }),
    promises: [
      FLOOR,
      spans("x", "width"),
      spans("y", "thickness"),
      spans("z", "length"),
      atHeight("top", dimension("thickness")),
    ],
  },
  "gym-heavy-bag": {
    create: () => asPartCase("case", AutoMovieArchetypeHeavyBag.part({ ...GYM_INPUTS.heavyBag, massKg: GYM_INPUTS.heavyBag.mass }), { seed: 1 }),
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
    create: () => asPartCase("case", AutoMovieArchetypeJumpRope.part({ ...GYM_INPUTS.rope, massKg: GYM_INPUTS.rope.mass }), { seed: 1 }),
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
    create: () => asPartCase("case", AutoMovieArchetypeJumpRopeHandle.part({ handle: "SR-1", massKg: 0.06 }), { seed: 1 }),
    promises: [
      spans("z", "handleLength"),
      {
        name: "the cord socket stands at the positive Z tip",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "cordMount" },
          along: "z",
        },
        equals: scaled("handleLength", 0.5),
        within: 1e-9,
      },
      faces("cordMount", "z"),
    ],
  },
  "gym-parallel-bars": {
    create: () => asPartCase("case", AutoMovieArchetypeParallelBars.part({ ...GYM_INPUTS.parallel.parallelBars, massKg: GYM_INPUTS.parallel.parallelBars.mass }), { seed: 1 }),
    promises: [
      FLOOR,
      spans("z", "length"),
      {
        name: "the bar axes stand their spacing apart across X",
        read: {
          type: "distance",
          from: { site: "rightGrip" },
          to: { site: "leftGrip" },
          along: "x",
        },
        equals: dimension("spacing"),
        within: 1e-9,
      },
      atHeight("leftGrip", dimension("height")),
    ],
  },
  "gym-pull-up-bar": {
    create: () => asPartCase("case", AutoMovieArchetypePullUpBar.part({ ...GYM_INPUTS.pullUpBar.gym, massKg: GYM_INPUTS.pullUpBar.gym.mass }), { seed: 1 }),
    promises: [
      FLOOR,
      between("upright-right", "upright-left", "length"),
      atHeight("bar", dimension("height")),
    ],
  },
  "gym-rhythmic-ball": {
    create: () => asPartCase("case", AutoMovieArchetypeRhythmicBall.part({ massKg: GYM_INPUTS.rhythmic.mass }), { seed: 1 }),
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
          to: { site: "push" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "gym-ring": {
    create: () => asPartCase("case", AutoMovieArchetypeRing.part({ ...GYM_INPUTS.ring, massKg: GYM_INPUTS.ring.mass }), { seed: 1 }),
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
    create: () => asPartCase("case", AutoMovieArchetypeRowingMachine.part({ ...GYM_INPUTS.rower }), { seed: 1 }),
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
    create: () => asPartCase("case", AutoMovieArchetypeSled.part({ ...GYM_INPUTS.sled }), { seed: 1 }),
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
    create: () => asPartCase("case", AutoMovieArchetypeSpringboard.part({ massKg: GYM_INPUTS.springboard.mass }), { seed: 1 }),
    promises: [
      FLOOR,
      spans("x", "width"),
      spans("z", "length"),
      atHeight("top", dimension("height")),
    ],
  },
  "gym-still-rings": {
    create: () => asPartCase("case", AutoMovieArchetypeStillRings.part({
      massKg: GYM_INPUTS.rings.mass,
      ringKg: GYM_INPUTS.rings.ringMass,
      strapKg: GYM_INPUTS.rings.strapMass,
      cableKg: GYM_INPUTS.rings.cableMass,
    }), { seed: 1 }),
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
    create: () => asPartCase("case", AutoMovieArchetypeStilt.part({ ...GYM_INPUTS.stilt, massKg: GYM_INPUTS.stilt.mass }), { seed: 1 }),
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
    create: () => asPartCase("case", AutoMovieArchetypeTightrope.part({ ...GYM_INPUTS.tightrope, massKg: GYM_INPUTS.tightrope.mass, height: 0.4, span: 12, overhang: 0.2 }), { seed: 1 }),
    promises: [
      FLOOR,
      between("post-right", "post-left", "span"),
      atHeight("bar", dimension("height")),
    ],
  },
  "gym-tightrope": {
    create: () => asPartCase("case", AutoMovieArchetypeTightrope.part({ ...GYM_INPUTS.tightrope, massKg: GYM_INPUTS.tightrope.mass }), { seed: 1 }),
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
    create: () => asPartCase("case", AutoMovieArchetypeTrampoline.part({ ...GYM_INPUTS.trampoline, massKg: GYM_INPUTS.trampoline.mass }), { seed: 1 }),
    promises: [
      FLOOR,
      spans("x", "width", ["bed"]),
      spans("z", "length", ["bed"]),
      atHeight("top", dimension("height")),
    ],
  },
  "gym-wooden-dummy": {
    create: () => asPartCase("case", AutoMovieArchetypeWoodenDummy.part({ ...GYM_INPUTS.woodenDummy, massKg: GYM_INPUTS.woodenDummy.mass }), { seed: 1 }),
    promises: [
      FLOOR,
      spans("y", "height", ["trunk"]),
      {
        name: "the upper arms sit at or above the shoulder height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "leftArm" },
          along: "y",
        },
        least: dimension("shoulder"),
      },
      faces("trunk", "z"),
    ],
  },
  "gym-rack-squat": {
    create: () => asPartCase("case", AutoMovieArchetypeRack.part({
      ...GYM_INPUTS.rack, massKg: GYM_INPUTS.rack.mass, pin: 12,
    }), { seed: 1 }),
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
