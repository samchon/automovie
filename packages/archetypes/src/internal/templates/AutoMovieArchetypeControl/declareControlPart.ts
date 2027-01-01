import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeControl } from "../../../templates/architecture/AutoMovieArchetypeControl";
import { CONTROL_CONSTANTS } from "./CONTROL_CONSTANTS";
const { CONTROL_BANDS, CONTROL_COLORS, CONTROL_DIAL, CONTROL_LEVERS, CONTROL_REFERENCE, CONTROL_SELECTOR, CONTROL_UNITS } = CONTROL_CONSTANTS;

type Dimension = AutoMovieArchetypeControl.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;

const STOP = {
  minimum: 0,
  maximum: null,
  unit: "degrees" as const,
  source: "Travel from rest to a stop is nonnegative.",
};

const HUB_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[0.92, 0], [1, 0.08], [1, 0.92], [0.92, 1]],
});
const BAR_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.08 });

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

/** Declare a ball lever or a selector dial on a panel in the `XY` plane, toward `+Z`. */
export function declareControlPart(params: AutoMovieArchetypeControl.IPartParams): IAutoMoviePartAssembly {
  return params.kind === "lever" ? declareLever(params) : declareDial(params);
}

function declareLever(params: AutoMovieArchetypeControl.ILeverPartParams): IAutoMoviePartAssembly {
  const usePublished = (params.source ?? "published") === "published";
  const listed = CONTROL_LEVERS[params.lever ?? "100"];
  const colors = { ...CONTROL_COLORS.lever, ...params.colors };
  const height: M = params.height ?? (0.38 + 1.22) / 2;
  const length: M = params.length ?? listed.length;
  const knobD: M = params.knob ?? listed.knob;
  const armD: M = params.arm ?? listed.arm;
  const hubD: M = params.hub ?? listed.hub;
  const bore: M = params.bore ?? listed.bore;
  const rise: M = params.rise ?? CONTROL_REFERENCE.rise;
  const mass: M = params.mass ?? listed.mass;
  const turn = params.turn;
  const reverse = params.reverse;

  const halfBore: M = mul([0.5, bore]);
  const knobR: M = mul([0.5, knobD]);
  const armTurn = AutoMovieArchetypeLocalFrame.turns([0, 0, halfBore], [{ axis: "x", degrees: rise }]);
  const knobSite = AutoMovieArchetypeContact.grip({
    length: knobD,
    radius: knobR,
    frame: place([0, length, 0], [0, 0, 1], [1, 0, 0]),
  });

  const shaftAssembly = AutoMovieArchetypePart.assemble({
    base: "mount",
    uses: {
      mount: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            hinge: { frame: place([0, 0, 0], [0, 0, 1], [0, 1, 0]), accepts: "base" },
            hub: { frame: place([0, 0, 0], [0, 0, 1], [0, 1, 0]), accepts: "support" },
            arm: { frame: armTurn, accepts: "support" },
          },
        ),
      ),
      hub: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { shape: { type: "tube", stations: [{ y: 0, outer: mul([0.5, hubD]) }, { y: bore, outer: mul([0.5, hubD]) }] }, material: "steel", color: colors.lever, weight: { type: "allocated", share: 6 } },
          ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
          drawing: params.drawings?.["shaft-hub"] ?? HUB_DRAWING,
        }),
      ),
      arm: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.assemble({
          base: "root",
          uses: {
            root: AutoMovieArchetypePart.use(
              AutoMovieArchetypePart.frame(
                {
                  origin: { frame: place([0, 0, 0]), accepts: "both" },
                  ball: { frame: place([0, length, 0]), accepts: "support" },
                  knob: { frame: knobSite.frame, accepts: "support" },
                },
                { knob: knobSite },
              ),
            ),
            rod: AutoMovieArchetypePart.use(
              AutoMovieArchetypePart.leaf({
                element: { shape: { type: "tube", stations: [{ y: 0, outer: mul([0.5, armD]) }, { y: length, outer: mul([0.5, armD]) }] }, material: "steel", color: colors.lever, weight: { type: "allocated", share: 3 } },
                ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
                drawing: params.drawings?.["shaft-arm"],
              }),
            ),
            ball: AutoMovieArchetypePart.use(
              AutoMovieArchetypePart.leaf({
                element: { shape: { type: "sphere", radius: knobR }, material: "abs", color: colors.knob, weight: { type: "allocated", share: 1 } },
                ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
                drawing: params.drawings?.["shaft-ball"],
              }),
            ),
          },
          joins: {
            rod: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "origin"), AutoMovieArchetypePart.ref("rod", "origin")),
            ball: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "ball"), AutoMovieArchetypePart.ref("ball", "origin")),
          },
          ports: {
            origin: AutoMovieArchetypePart.ref("root", "origin"),
            knob: AutoMovieArchetypePart.ref("root", "knob"),
          },
          sites: { knob: AutoMovieArchetypePart.ref("root", "knob") },
        }),
      ),
    },
    joins: {
      hub: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "hub"), AutoMovieArchetypePart.ref("hub", "origin")),
      arm: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "arm"), AutoMovieArchetypePart.ref("arm", "origin")),
    },
    ports: {
      hinge: AutoMovieArchetypePart.ref("mount", "hinge"),
      knob: AutoMovieArchetypePart.ref("arm", "knob"),
    },
    sites: { knob: AutoMovieArchetypePart.ref("arm", "knob") },
  });

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({
    height,
    length: usePublished || params.length !== undefined ? length : undefined,
    knob: usePublished || params.knob !== undefined ? knobD : undefined,
    arm: usePublished || params.arm !== undefined ? armD : undefined,
    hub: usePublished || params.hub !== undefined ? hubD : undefined,
    bore: usePublished || params.bore !== undefined ? bore : undefined,
    mass: usePublished || params.mass !== undefined ? mass : undefined,
    rise, turn, reverse,
  })) {
    if (typeof v === "number") numeric[k] = v;
  }
  const reqLever = (unit: "m" | "kg", key: string) =>
    AutoMovieArchetypeDraw.limitRange<Dimension>(unit, 0, null, `The specimen has a ${key}.`, { open: "minimum", required: true as const });
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    height: AutoMovieArchetypeDraw.limitPositive("m", "The lever's shaft stands above the floor."),
    length: AutoMovieArchetypeDraw.limitPositive("m", "The arm reaches from the shaft to the ball."),
    knob: AutoMovieArchetypeDraw.limitPositive("m", "The ball has a diameter."),
    arm: AutoMovieArchetypeDraw.limitPositive("m", "The arm has a diameter."),
    hub: AutoMovieArchetypeDraw.limitPositive("m", "The shaft has a hub."),
    bore: AutoMovieArchetypeDraw.limitPositive("m", "The hub has depth along the shaft."),
    mass: AutoMovieArchetypeDraw.limitPositive("kg", "The lever has a mass."),
    rise: AutoMovieArchetypeDraw.limitAngle(0, 90, "The arm leans off the panel, less than straight out."),
    ...(turn === undefined ? {} : { turn: STOP }),
    ...(reverse === undefined ? {} : { reverse: STOP }),
  };

  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "control",
      units: CONTROL_UNITS,
      bands: CONTROL_BANDS,
      fixed: numeric,
      limits,
      choices: {
        source: {
          value: usePublished ? "published" : "specimen",
          options: {
            published: {},
            specimen: {
              limits: {
                length: reqLever("m", "length"),
                knob: reqLever("m", "knob"),
                arm: reqLever("m", "arm"),
                hub: reqLever("m", "hub"),
                bore: reqLever("m", "bore"),
                mass: reqLever("kg", "mass"),
              },
              ...(params.lever !== undefined
                ? { choices: { lever: { value: params.lever, options: { none: {} } } } }
                : {}),
            },
          },
        },
      },
      constraints: [{ terms: { length: 1, hub: -0.5, knob: -0.5 }, minimum: 0, reason: "The knob lies beyond the hub." }],
    }),
    uses: {
      body: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          base: { frame: place([0, 0, 0]), accepts: "both" },
          shaft: { frame: place([0, height, 0], [0, 0, 1], [0, 1, 0]), accepts: "support" },
        }),
      ),
      shaft: AutoMovieArchetypePart.use(shaftAssembly),
    },
    joins: {
      shaft: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("body", "shaft"),
        AutoMovieArchetypePart.ref("shaft", "hinge"),
        turn === undefined && reverse === undefined ? "endless" : [mul([-1, reverse ?? 0]), turn ?? 0],
      ),
    },
    controls: { shaft: { joint: "shaft" } },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      knob: AutoMovieArchetypePart.ref("shaft", "knob"),
    },
    sites: {
      knob: AutoMovieArchetypePart.ref("shaft", "knob"),
    },
    totalKg: mass,
  });
}

function declareDial(params: AutoMovieArchetypeControl.IDialPartParams): IAutoMoviePartAssembly {
  const usePublished = (params.source ?? "published") === "published";
  const build = { ...CONTROL_DIAL, ...params.build };
  const colors = { ...CONTROL_COLORS.dial, ...params.colors };
  const height: M = params.height ?? (0.38 + 1.22) / 2;
  const head: M = params.head ?? CONTROL_SELECTOR.head;
  const proud: M = params.proud ?? CONTROL_SELECTOR.proud;
  const turn: M = params.turn ?? CONTROL_SELECTOR.turn;
  const reverse: M = params.reverse ?? (usePublished ? CONTROL_SELECTOR.turn : 0);
  const mass: M = params.mass ?? CONTROL_SELECTOR.mass;
  const radius: M = mul([0.5, head]);
  const bezelH: M = mul([build.bezel, proud]);
  const barH: M = mul([1 - build.bezel, proud]);
  const dialFace = AutoMovieArchetypeContact.round({ radius, frame: place([0, 0, 0], [0, 0, 1], [1, 0, 0]) });

  const dialAssembly = AutoMovieArchetypePart.assemble({
    base: "mount",
    uses: {
      mount: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            hinge: { frame: place([0, 0, 0], [0, 0, 1], [1, 0, 0]), accepts: "base" },
            head: { frame: place([0, 0, mul([-1, proud])], [0, 0, 1], [1, 0, 0]), accepts: "support" },
            bar: { frame: place([0, 0, mul([-0.5, barH])]), accepts: "support" },
            dialFace: { frame: dialFace.frame, accepts: "support" },
          },
          { dialFace },
        ),
      ),
      head: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: bezelH, outer: radius }] }, material: "aluminium", color: colors.head, weight: { type: "allocated", share: 3 } },
          ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
          drawing: params.drawings?.["dial-head"] ?? HUB_DRAWING,
        }),
      ),
      bar: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { shape: { type: "box", width: mul([build.barWidth, head]), height: mul([build.barLength, head]), depth: barH }, material: "abs", color: colors.bar, weight: { type: "allocated", share: 1 } },
          ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
          drawing: params.drawings?.["dial-bar"] ?? BAR_DRAWING,
        }),
      ),
    },
    joins: {
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "head"), AutoMovieArchetypePart.ref("head", "origin")),
      bar: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "bar"), AutoMovieArchetypePart.ref("bar", "origin")),
    },
    ports: {
      hinge: AutoMovieArchetypePart.ref("mount", "hinge"),
      dialFace: AutoMovieArchetypePart.ref("mount", "dialFace"),
    },
    sites: { dialFace: AutoMovieArchetypePart.ref("mount", "dialFace") },
  });

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({
    height,
    head: usePublished || params.head !== undefined ? head : undefined,
    proud: usePublished || params.proud !== undefined ? proud : undefined,
    turn: usePublished || params.turn !== undefined ? turn : undefined,
    reverse,
    mass: usePublished || params.mass !== undefined ? mass : undefined,
  })) {
    if (typeof v === "number") numeric[k] = v;
  }
  const reqDial = (unit: "m" | "kg" | "degrees", reason: string) =>
    AutoMovieArchetypeDraw.limitRange<Dimension>(unit, 0, null, reason, { open: "minimum", required: true as const });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "control",
      units: CONTROL_UNITS,
      bands: CONTROL_BANDS,
      fixed: numeric,
      choices: {
        source: {
          value: usePublished ? "published" : "specimen",
          options: {
            published: {},
            specimen: {
              limits: {
                head: reqDial("m", "The head has a diameter."),
                proud: reqDial("m", "The head stands off the panel."),
                turn: reqDial("degrees", "The dial turns so far from its middle to its stop."),
                mass: reqDial("kg", "The dial has a mass."),
                reverse: STOP,
              },
            },
          },
        },
      },
      limits: {
        height: AutoMovieArchetypeDraw.limitPositive("m", "The selector stands above the floor."),
        head: AutoMovieArchetypeDraw.limitPositive("m", "The head has a diameter."),
        proud: AutoMovieArchetypeDraw.limitPositive("m", "The head stands off the panel."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "The dial has a mass."),
        turn: STOP,
        reverse: STOP,
      },
    }),
    uses: {
      body: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          base: { frame: place([0, 0, 0]), accepts: "both" },
          dial: { frame: place([0, height, proud], [0, 0, 1], [1, 0, 0]), accepts: "support" },
        }),
      ),
      dial: AutoMovieArchetypePart.use(dialAssembly),
    },
    joins: {
      dial: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "dial"), AutoMovieArchetypePart.ref("dial", "hinge"), [mul([-1, reverse]), turn]),
    },
    controls: { dial: { joint: "dial" } },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      dialFace: AutoMovieArchetypePart.ref("dial", "dialFace"),
    },
    sites: {
      dialFace: AutoMovieArchetypePart.ref("dial", "dialFace"),
    },
    totalKg: mass,
  });
}

void sum;
