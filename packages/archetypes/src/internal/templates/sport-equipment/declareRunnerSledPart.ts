import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";

type M = IAutoMovieModelDeclaration.IExpression<string>;

const SLED_UNITS = {
  length: "m", width: "m", height: "m", mass: "kg",
  kneeInset: "m", steer: "degrees",
  barDepth: "m", deckThickness: "m", inset: "m", kneeLength: "m", nose: "m",
  runnerWidth: "m", runnerHeight: "m", seat: "m",
} as const;
type SledDim = keyof typeof SLED_UNITS;

/** Declare a runner sled with two flexible runners, birch deck and hinged steering bar. */
export function declareRunnerSledPart(input: {
  readonly model?: "flexibleFlyer54" | "flexibleFlyer48" | "flexibleFlyer60" | "specimen";
  readonly length?: M;
  readonly width?: M;
  readonly height?: M;
  readonly massKg?: M;
  readonly kneeInset?: M;
  readonly steer?: M;
  readonly barDepth?: M;
  readonly deckThickness?: M;
  readonly inset?: M;
  readonly kneeLength?: M;
  readonly nose?: M;
  readonly runnerWidth?: M;
  readonly runnerHeight?: M;
  readonly seat?: M;
  readonly colors?: Readonly<Partial<Record<"runners" | "wood", string>>>;
} = {}): IAutoMoviePartAssembly {
  const models = {
    flexibleFlyer54: { length: 54 * 0.0254, width: 20.5 * 0.0254, height: 6.5 * 0.0254, mass: 13 * 0.45359237 },
    flexibleFlyer48: { length: 48 * 0.0254, width: 20.5 * 0.0254, height: 6.5 * 0.0254, mass: 12 * 0.45359237 },
    flexibleFlyer60: { length: 60 * 0.0254, width: 20.5 * 0.0254, height: 6.5 * 0.0254, mass: 14 * 0.45359237 },
  } as const;
  const modelKey = input.model ?? "flexibleFlyer54";
  const model = modelKey === "specimen" ? models.flexibleFlyer54 : models[modelKey];
  const length = input.length ?? model.length;
  const width = input.width ?? model.width;
  const height = input.height ?? model.height;
  const massKg = input.massKg ?? model.mass;
  const kneeInset = input.kneeInset ?? 0.17;
  const steer = input.steer ?? 5;
  const barDepth = input.barDepth ?? 0.05;
  const deckThickness = input.deckThickness ?? 0.02;
  const inset = input.inset ?? 0.05;
  const kneeLength = input.kneeLength ?? 0.03;
  const nose = input.nose ?? 0.18;
  const runnerWidth = input.runnerWidth ?? 0.012;
  const runnerHeight = input.runnerHeight ?? 0.025;
  const seat = input.seat ?? 0.2;
  const fixed: Partial<Record<SledDim, number>> = {};
  const addNum = (key: SledDim, value: M | undefined): void => {
    if (typeof value === "number") fixed[key] = value;
  };
  addNum("length", input.length);
  addNum("width", input.width);
  addNum("height", input.height);
  addNum("mass", input.massKg);
  addNum("kneeInset", kneeInset);
  addNum("steer", steer);
  addNum("barDepth", barDepth);
  addNum("deckThickness", deckThickness);
  addNum("inset", inset);
  addNum("kneeLength", kneeLength);
  addNum("nose", nose);
  addNum("runnerWidth", runnerWidth);
  addNum("runnerHeight", runnerHeight);
  addNum("seat", seat);
  const draw = AutoMovieArchetypeDraw.draw<SledDim>({
    family: "runnerSled",
    units: SLED_UNITS,
    fixed,
    limits: {
      barDepth: AutoMovieArchetypeDraw.limitPositive("m", "The steering bar has a depth."),
      deckThickness: AutoMovieArchetypeDraw.limitPositive("m", "The deck is a board."),
      inset: AutoMovieArchetypeDraw.limitPositive("m", "The runners stand in from the deck's sides."),
      kneeLength: AutoMovieArchetypeDraw.limitPositive("m", "Each knee has a length."),
      nose: AutoMovieArchetypeDraw.limitPositive("m", "The runners curl up ahead of the deck."),
      runnerWidth: AutoMovieArchetypeDraw.limitPositive("m", "A runner has a width."),
      runnerHeight: AutoMovieArchetypeDraw.limitPositive("m", "A runner has a height."),
      seat: AutoMovieArchetypeDraw.limitPositive("m", "The rider's hips lie ahead of the deck's rear edge."),
      steer: AutoMovieArchetypeDraw.limitAngle(1, 30, "The steering bar turns about its middle."),
    },
    choices: {
      model: AutoMovieArchetypeDraw.choice<SledDim>({
        value: modelKey,
        options: {
          flexibleFlyer54: { figures: models.flexibleFlyer54 },
          flexibleFlyer48: { figures: models.flexibleFlyer48 },
          flexibleFlyer60: { figures: models.flexibleFlyer60 },
          specimen: {
            limits: {
              length: AutoMovieArchetypeDraw.limitPositive("m", "The author's sled has a length."),
              width: AutoMovieArchetypeDraw.limitPositive("m", "The author's sled has a width."),
              height: AutoMovieArchetypeDraw.limitPositive("m", "The author's sled has a height."),
              mass: AutoMovieArchetypeDraw.limitPositive("kg", "The author's sled has a weight."),
            },
          },
        },
      }),
    },
  });
  const colors = { runners: "#b3261e", wood: "#d8b98a", ...input.colors };
  const run = AutoMovieArchetypeMeasure.difference(length, nose);
  const halfLength = AutoMovieArchetypeMeasure.product([0.5, length]);
  const halfWidth = AutoMovieArchetypeMeasure.product([0.5, width]);
  const runnerX = AutoMovieArchetypeMeasure.difference(halfWidth, inset);
  const negRunnerX = AutoMovieArchetypeMeasure.difference(0, runnerX);
  const deckZ = AutoMovieArchetypeMeasure.sum([
    AutoMovieArchetypeMeasure.product([-1, halfLength]),
    AutoMovieArchetypeMeasure.product([0.5, run]),
  ]);
  const barZ = AutoMovieArchetypeMeasure.difference(halfLength, AutoMovieArchetypeMeasure.product([0.5, barDepth]));
  const deckMidY = AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([0.5, deckThickness]));
  const kneeHeight = AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.sum([deckThickness, runnerHeight]));
  const kneeMidY = AutoMovieArchetypeMeasure.sum([runnerHeight, AutoMovieArchetypeMeasure.product([0.5, kneeHeight])]);
  const reach = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, run]), kneeInset);
  const deckFrontZ = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([-1, halfLength]), run]);
  const barBottomY = AutoMovieArchetypeMeasure.difference(height, deckThickness);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const metal = { material: "steel", color: colors.runners, weight: { type: "allocated" as const } };
  const wood = { material: "wood", color: colors.wood, weight: { type: "allocated" as const } };
  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    mount: { frame: identity, accepts: "support" },
    steering: { frame: AutoMovieArchetypeLocalFrame.turns([0, deckMidY, barZ], []), accepts: "both" },
  };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {};
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed> | ReturnType<typeof AutoMovieArchetypePart.hinge>> = {};
  const sites: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {};
  const box = (name: string, w: M, h: M, d: M, x: M, y: M, z: M, material: typeof metal) => {
    const leaf = AutoMovieArchetypePart.leaf({
      element: { shape: { type: "box", width: w, height: h, depth: d }, ...material },
      ports: { base: { frame: identity, accepts: "both" } },
    });
    framePorts[`${name}At`] = { frame: AutoMovieArchetypeLocalFrame.turns([x, y, z], []), accepts: "support" };
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `${name}At`), AutoMovieArchetypePart.ref(name, "base"));
  };
  box("deck", width, deckThickness, run, 0, deckMidY, deckZ, wood);
  const topSite = AutoMovieArchetypeContact.face({
    frame: AutoMovieArchetypeLocalFrame.turns([0, height, deckZ], []),
    width,
    depth: run,
  });
  const leftRailSite = AutoMovieArchetypeContact.edge({
    frame: AutoMovieArchetypeLocalFrame.facing([halfWidth, height, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([-1, halfLength]), seat])], [1, 0, 0], [0, 0, 1]),
    length: AutoMovieArchetypeMeasure.product([0.5, run]),
  });
  const rightRailSite = AutoMovieArchetypeContact.edge({
    frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.difference(0, halfWidth), height, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([-1, halfLength]), seat])], [-1, 0, 0], [0, 0, 1]),
    length: AutoMovieArchetypeMeasure.product([0.5, run]),
  });
  for (const { side, x } of [{ side: "left", x: runnerX }, { side: "right", x: negRunnerX }] as const) {
    box(`${side}Runner`, runnerWidth, runnerHeight, run, x, AutoMovieArchetypeMeasure.product([0.5, runnerHeight]), deckZ, metal);
    for (const { at, z } of [
      { at: "Rear", z: AutoMovieArchetypeMeasure.difference(deckZ, reach) },
      { at: "Middle", z: deckZ },
      { at: "Front", z: AutoMovieArchetypeMeasure.sum([deckZ, reach]) },
    ] as const) {
      box(`${side}Knee${at}`, runnerWidth, kneeHeight, kneeLength, x, kneeMidY, z, metal);
    }
    const curl = AutoMovieArchetypeBar.between({
      matter: metal,
      from: [x, AutoMovieArchetypeMeasure.product([0.5, runnerHeight]), deckFrontZ],
      to: [x, barBottomY, barZ],
      radius: AutoMovieArchetypeMeasure.product([0.5, runnerWidth]),
    });
    uses[`${side}Curl`] = AutoMovieArchetypePart.use(curl);
    joins[`${side}Curl`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref(`${side}Curl`, "base"));
  }
  const footSpan = AutoMovieArchetypeMeasure.product([2, inset]);
  const halfDeck = AutoMovieArchetypeMeasure.product([0.5, deckThickness]);
  const leftFoot = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.facing([runnerX, 0, AutoMovieArchetypeMeasure.product([-0.5, barDepth])], [0, 0, -1], [1, 0, 0]),
    shape: { type: "handle", length: footSpan, radius: halfDeck },
  });
  const rightFoot = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.facing([negRunnerX, 0, AutoMovieArchetypeMeasure.product([-0.5, barDepth])], [0, 0, -1], [1, 0, 0]),
    shape: { type: "handle", length: footSpan, radius: halfDeck },
  });
  const steeringLeaf = AutoMovieArchetypePart.leaf({
    element: { shape: { type: "box", width, height: deckThickness, depth: barDepth }, ...wood },
    ports: {
      base: { frame: identity, accepts: "both" },
      leftFoot: { frame: leftFoot.frame, accepts: "support" },
      rightFoot: { frame: rightFoot.frame, accepts: "support" },
    },
    sites: { leftFoot, rightFoot },
  });
  uses.steeringBar = AutoMovieArchetypePart.use(steeringLeaf);
  joins.steering = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("frame", "steering"),
    AutoMovieArchetypePart.ref("steeringBar", "base"),
    [AutoMovieArchetypeMeasure.difference(0, steer), steer],
  );
  sites.top = AutoMovieArchetypePart.ref("frame", "top");
  sites.leftRail = AutoMovieArchetypePart.ref("frame", "leftRail");
  sites.rightRail = AutoMovieArchetypePart.ref("frame", "rightRail");
  sites.leftFoot = AutoMovieArchetypePart.ref("steeringBar", "leftFoot");
  sites.rightFoot = AutoMovieArchetypePart.ref("steeringBar", "rightFoot");
  framePorts.top = { frame: topSite.frame, accepts: "support" };
  framePorts.leftRail = { frame: leftRailSite.frame, accepts: "support" };
  framePorts.rightRail = { frame: rightRailSite.frame, accepts: "support" };
  const frame = AutoMovieArchetypePart.frame(framePorts, { top: topSite, leftRail: leftRailSite, rightRail: rightRailSite });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw,
    uses: { frame: AutoMovieArchetypePart.use(frame), ...uses },
    joins,
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...sites },
    sites,
    controls: { steering: { joint: "steering" } },
    totalKg: massKg,
    bends: [
      {
        form: "free",
        part: "leftRunner",
        bend: {
          id: "leftRunnerBend",
          about: { x: 0, y: -1, z: 0 },
          turn: steer,
          longest: AutoMovieArchetypeMeasure.product([0.25, run]),
          halvings: 2,
          held: "first",
          form: [{ at: 0, bend: 0 }, { at: 1, bend: 1 }],
          by: { coordinate: { of: "steering" }, full: steer },
          carries: ["leftCurl"],
        },
      },
      {
        form: "free",
        part: "rightRunner",
        bend: {
          id: "rightRunnerBend",
          about: { x: 0, y: -1, z: 0 },
          turn: steer,
          longest: AutoMovieArchetypeMeasure.product([0.25, run]),
          halvings: 2,
          held: "first",
          form: [{ at: 0, bend: 0 }, { at: 1, bend: 1 }],
          by: { coordinate: { of: "steering" }, full: steer },
          carries: ["rightCurl"],
        },
      },
    ],
  });
}
