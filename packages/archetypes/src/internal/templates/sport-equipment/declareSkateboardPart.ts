import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";

type M = IAutoMovieModelDeclaration.IExpression<string>;

const SKATE_UNITS = {
  width: "m", length: "m", wheelbase: "m", thickness: "m", truck: "m", wheel: "m",
  tread: "m", baseplate: "m", nose: "m", tail: "m", kick: "degrees", corner: "m",
  pop: "m", lean: "degrees", pivot: "degrees", noseReach: "m", tailReach: "m", mass: "kg",
} as const;
type SkateDim = keyof typeof SKATE_UNITS;

/** Declare a skateboard with leaning trucks, spinning wheels and deck contact sites. */
export function declareSkateboardPart(input: {
  readonly model?: "7.75x31.75" | "8.5x33.5" | "specimen";
  readonly length?: M;
  readonly width?: M;
  readonly wheelbase?: M;
  readonly thickness?: M;
  readonly truck?: M;
  readonly wheel?: M;
  readonly tread?: M;
  readonly baseplate?: M;
  readonly nose?: M;
  readonly tail?: M;
  readonly kick?: M;
  readonly corner?: M;
  readonly pop?: M;
  readonly lean?: M;
  readonly pivot?: M;
  readonly massKg?: M;
  readonly colors?: Readonly<Partial<Record<"deck" | "trucks" | "wheels", string>>>;
} = {}): IAutoMoviePartAssembly {
  const models = {
    "7.75x31.75": { width: 7.75 * 0.0254, length: 31.75 * 0.0254, wheelbase: 14 * 0.0254 },
    "8.5x33.5": { width: 8.5 * 0.0254, length: 33.5 * 0.0254, wheelbase: 15 * 0.0254 },
  } as const;
  const modelKey = input.model ?? "7.75x31.75";
  const stock = modelKey === "specimen" ? models["7.75x31.75"] : models[modelKey];
  const length = input.length ?? stock.length;
  const width = input.width ?? stock.width;
  const wheelbase = input.wheelbase ?? stock.wheelbase;
  const thickness = input.thickness ?? (7 / 16) * 0.0254;
  const truck = input.truck ?? 0.055;
  const wheel = input.wheel ?? 0.052;
  const tread = input.tread ?? 0.032;
  const baseplate = input.baseplate ?? 0.08;
  const nose = input.nose ?? 0.17;
  const tail = input.tail ?? 0.16;
  const kick = input.kick ?? 20;
  const corner = input.corner ?? 0.08;
  const pop = input.pop ?? 0.03;
  const lean = input.lean ?? 15;
  const pivot = input.pivot ?? 45;
  const massKg = input.massKg ?? 3;
  const fixed: Partial<Record<SkateDim, number>> = {};
  const addNum = (key: SkateDim, value: M | undefined): void => {
    if (typeof value === "number") fixed[key] = value;
  };
  addNum("width", input.width);
  addNum("length", input.length);
  addNum("wheelbase", input.wheelbase);
  addNum("thickness", thickness);
  addNum("truck", truck);
  addNum("wheel", wheel);
  addNum("tread", input.tread);
  addNum("baseplate", input.baseplate);
  addNum("nose", nose);
  addNum("tail", tail);
  addNum("kick", kick);
  addNum("corner", corner);
  addNum("pop", pop);
  addNum("lean", lean);
  addNum("pivot", pivot);
  addNum("mass", input.massKg);
  const draw = AutoMovieArchetypeDraw.draw<SkateDim>({
    family: "skateboard",
    units: SKATE_UNITS,
    fixed,
    limits: {
      mass: AutoMovieArchetypeDraw.limitPositive("kg", "Weigh the complete assembly in kilograms."),
      tread: AutoMovieArchetypeDraw.limitPositive("m", "A wheel has a width."),
      baseplate: AutoMovieArchetypeDraw.limitPositive("m", "A truck has a length."),
      kick: AutoMovieArchetypeDraw.limitAngle(0, 60, "The deck's ends rise from its flat middle."),
      lean: AutoMovieArchetypeDraw.limitAngle(1, 45, "The bushings let the deck lean over a truck."),
      pivot: AutoMovieArchetypeDraw.limitAngle(0, 90, "A truck pivots about an axis between level and upright."),
    },
    laws: {
      noseReach: AutoMovieArchetypeMeasure.product([{ dimension: "nose" }, AutoMovieArchetypeMeasure.cos({ dimension: "kick" })]),
      tailReach: AutoMovieArchetypeMeasure.product([{ dimension: "tail" }, AutoMovieArchetypeMeasure.cos({ dimension: "kick" })]),
    },
    constraints: [
      AutoMovieArchetypeDraw.constraint<SkateDim>({ terms: { width: 1, corner: -2 }, minimum: 0, reason: "The rounded corners of an end lie side by side." }),
      AutoMovieArchetypeDraw.constraint<SkateDim>({ terms: { nose: 1, corner: -1 }, minimum: 0, reason: "The nose is as long as its rounded corners." }),
      AutoMovieArchetypeDraw.constraint<SkateDim>({ terms: { tail: 1, corner: -1 }, minimum: 0, reason: "The tail is as long as its rounded corners." }),
      AutoMovieArchetypeDraw.constraint<SkateDim>({ terms: { width: 1, tread: -2 }, minimum: 0, reason: "A truck has a hanger between its wheels." }),
    ],
    choices: {
      model: AutoMovieArchetypeDraw.choice<SkateDim>({
        value: modelKey,
        options: {
          "7.75x31.75": { figures: models["7.75x31.75"] },
          "8.5x33.5": { figures: models["8.5x33.5"] },
          specimen: {
            limits: {
              width: AutoMovieArchetypeDraw.limitPositive("m", "The author's deck has a width."),
              length: AutoMovieArchetypeDraw.limitPositive("m", "The author's deck has a length."),
              wheelbase: AutoMovieArchetypeDraw.limitPositive("m", "The author's deck has a wheelbase."),
            },
          },
        },
      }),
    },
  });
  const colors = { deck: "#c8a77a", trucks: "#9aa1a8", wheels: "#f2efe6", ...input.colors };
  const negLean = AutoMovieArchetypeMeasure.difference(0, lean);
  const wheelR = AutoMovieArchetypeMeasure.product([0.5, wheel]);
  const deckBottom = AutoMovieArchetypeMeasure.sum([wheelR, truck]);
  const truckMid = AutoMovieArchetypeMeasure.sum([wheelR, AutoMovieArchetypeMeasure.product([0.5, truck])]);
  const noseReach = AutoMovieArchetypeMeasure.product([nose, AutoMovieArchetypeMeasure.cos(kick)]);
  const tailReach = AutoMovieArchetypeMeasure.product([tail, AutoMovieArchetypeMeasure.cos(kick)]);
  const flat = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.difference(length, noseReach), tailReach);
  const frontZ = AutoMovieArchetypeMeasure.product([-0.5, wheelbase]);
  const rearZ = AutoMovieArchetypeMeasure.product([0.5, wheelbase]);
  const hangerWidth = AutoMovieArchetypeMeasure.difference(width, AutoMovieArchetypeMeasure.product([2, tread]));
  const xWheel = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, width]), AutoMovieArchetypeMeasure.product([0.5, tread]));
  const negXWheel = AutoMovieArchetypeMeasure.difference(0, xWheel);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const deckFace = (z: M, depth: M) => AutoMovieArchetypeContact.face({
    frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, thickness]), z], []),
    width,
    depth,
  });
  const top = deckFace(0, flat);
  const frontStance = deckFace(AutoMovieArchetypeMeasure.product([-0.5, wheelbase]), baseplate);
  const rearStance = deckFace(AutoMovieArchetypeMeasure.product([0.5, wheelbase]), baseplate);
  const tailStance = deckFace(AutoMovieArchetypeMeasure.product([0.5, flat]), AutoMovieArchetypeMeasure.product([2, pop]));
  const noseSite = AutoMovieArchetypeContact.face({
    frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, thickness]), nose]), AutoMovieArchetypeMeasure.product([-0.5, flat])], [0, 1, 0], [1, 0, 0]),
    width,
    depth: nose,
  });
  const tailSite = AutoMovieArchetypeContact.face({
    frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, thickness]), tail]), AutoMovieArchetypeMeasure.product([0.5, flat])], [0, 1, 0], [1, 0, 0]),
    width,
    depth: tail,
  });
  const tailFace = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, thickness]), AutoMovieArchetypeMeasure.product([0.5, flat])], [0, 0, 1], [1, 0, 0]),
  });
  const deckSites = { top, frontStance, rearStance, tailStance, nose: noseSite, tail: tailSite, tailFace };
  const deckPorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-0.5, thickness]), 0], []), accepts: "both" },
  };
  for (const [name, site] of Object.entries(deckSites)) deckPorts[name] = { frame: site.frame, accepts: "support" };
  const deck = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height: thickness, depth: flat },
      material: "wood",
      color: colors.deck,
      weight: { type: "allocated" },
    },
    ports: deckPorts,
    sites: deckSites,
  });
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    frame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      base: { frame: identity, accepts: "both" },
      deckMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, deckBottom, 0], []), accepts: "support" },
      frontPivot: { frame: AutoMovieArchetypeLocalFrame.turns([0, truckMid, frontZ], [{ axis: "x", degrees: AutoMovieArchetypeMeasure.difference(pivot, 90) }]), accepts: "both" },
      backPivot: { frame: AutoMovieArchetypeLocalFrame.turns([0, truckMid, rearZ], [{ axis: "x", degrees: AutoMovieArchetypeMeasure.difference(90, pivot) }]), accepts: "both" },
    })),
    deck: AutoMovieArchetypePart.use(deck),
  };
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed> | ReturnType<typeof AutoMovieArchetypePart.hinge>> = {
    deck: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "deckMount"), AutoMovieArchetypePart.ref("deck", "base")),
  };
  const sites: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {};
  for (const name of Object.keys(deckSites)) {
    sites[name] = AutoMovieArchetypePart.ref("deck", name);
  }
  const controls: Record<string, { readonly joint: string }> = {};
  for (const [k, restPrefix] of [["front", "front"], ["back", "rear"]] as const) {
    const truckPorts: Record<string, IAutoMoviePartPort> = {
      base: { frame: identity, accepts: "both" },
      leftAxle: { frame: AutoMovieArchetypeLocalFrame.quaternion([xWheel, AutoMovieArchetypeMeasure.difference(0, AutoMovieArchetypeMeasure.product([0.5, truck])), 0], [0.5, -0.5, 0.5, 0.5]), accepts: "both" },
      rightAxle: { frame: AutoMovieArchetypeLocalFrame.quaternion([negXWheel, AutoMovieArchetypeMeasure.difference(0, AutoMovieArchetypeMeasure.product([0.5, truck])), 0], [0.5, -0.5, 0.5, 0.5]), accepts: "both" },
      [`${restPrefix}LeftWheelRest`]: { frame: AutoMovieArchetypeLocalFrame.turns([negXWheel, AutoMovieArchetypeMeasure.difference(0, truckMid), 0], []), accepts: "support" },
      [`${restPrefix}RightWheelRest`]: { frame: AutoMovieArchetypeLocalFrame.turns([xWheel, AutoMovieArchetypeMeasure.difference(0, truckMid), 0], []), accepts: "support" },
    };
    const leftRest = AutoMovieArchetypeContact.of({
      frame: AutoMovieArchetypeLocalFrame.turns([negXWheel, AutoMovieArchetypeMeasure.difference(0, truckMid), 0], []),
      shape: { type: "handle", length: tread, radius: wheelR },
    });
    const rightRest = AutoMovieArchetypeContact.of({
      frame: AutoMovieArchetypeLocalFrame.turns([xWheel, AutoMovieArchetypeMeasure.difference(0, truckMid), 0], []),
      shape: { type: "handle", length: tread, radius: wheelR },
    });
    const truckSites = {
      [`${restPrefix}LeftWheelRest`]: leftRest,
      [`${restPrefix}RightWheelRest`]: rightRest,
    };
    const truckLeaf = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: hangerWidth, height: truck, depth: baseplate },
        material: "steel",
        color: colors.trucks,
        weight: { type: "allocated" },
      },
      ports: truckPorts,
      sites: truckSites,
    });
    const truckName = `truck_${k}`;
    uses[truckName] = AutoMovieArchetypePart.use(truckLeaf);
    joins[`${k}Lean`] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("frame", `${k}Pivot`),
      AutoMovieArchetypePart.ref(truckName, "base"),
      [negLean, lean],
    );
    controls[`${k}Lean`] = { joint: `${k}Lean` };
    for (const side of ["left", "right"] as const) {
      const wheelName = `wheel_${k}_${side}`;
      const wheelLeaf = AutoMovieArchetypePart.leaf({
        element: {
          shape: {
            type: "tube",
            stations: [
              { y: AutoMovieArchetypeMeasure.product([-0.5, tread]), outer: wheelR },
              { y: AutoMovieArchetypeMeasure.product([0.5, tread]), outer: wheelR },
            ],
          },
          material: "rubber",
          color: colors.wheels,
          weight: { type: "allocated" },
        },
        ports: { base: { frame: identity, accepts: "both" } },
      });
      uses[wheelName] = AutoMovieArchetypePart.use(wheelLeaf);
      joins[`${k}-${side}-spin`] = AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref(truckName, `${side}Axle`),
        AutoMovieArchetypePart.ref(wheelName, "base"),
        "endless",
      );
      controls[`${k}-${side}-spin`] = { joint: `${k}-${side}-spin` };
    }
    const leftSite = `${restPrefix}LeftWheelRest`;
    const rightSite = `${restPrefix}RightWheelRest`;
    sites[leftSite] = AutoMovieArchetypePart.ref(truckName, leftSite);
    sites[rightSite] = AutoMovieArchetypePart.ref(truckName, rightSite);
  }
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw,
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...sites },
    sites,
    controls,
    totalKg: massKg,
  });
}

