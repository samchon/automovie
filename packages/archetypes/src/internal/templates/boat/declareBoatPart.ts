import type {
  AutoMovieModelUnit,
  IAutoMovieModelChoice,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { BOAT_BANDS } from "./BOAT_BANDS";
import { BOAT_BLADE_BANDS } from "./BOAT_BLADE_BANDS";
import { BOAT_COLORS } from "./BOAT_COLORS";
import { BOAT_FORMS } from "./BOAT_FORMS";
import { BOAT_LAUNCH } from "./BOAT_LAUNCH";
import { BOAT_LAWS } from "./BOAT_LAWS";
import { BOAT_LAYUPS } from "./BOAT_LAYUPS";
import { BOAT_MODELS } from "./BOAT_MODELS";
import { BOAT_UNITS } from "./BOAT_UNITS";
import type { BoatCanoeModel } from "./BoatCanoeModel";
import type { BoatColored } from "./BoatColored";
import type { BoatDimension } from "./BoatDimension";
import type { BoatPartDimension } from "./BoatPartDimension";
import type { E } from "./E";
import type { IBoatForm } from "./IBoatForm";
import type { IBoatPartInput } from "./IBoatPartInput";
import type { IBoatSeat } from "./IBoatSeat";
import { addOarSide } from "./addOarSide";
import { boatFittings } from "./boatFittings";
import { boatSeats } from "./boatSeats";
import { declareBoatHullPart } from "./declareBoatHullPart";
import { diff } from "./diff";
import { identityFrame } from "./identityFrame";
import { levelOars } from "./levelOars";
import { listBoatConstraints } from "./listBoatConstraints";
import { mkPort } from "./mkPort";
import { oarHang } from "./oarHang";
import { passDrawn } from "./passDrawn";
import { prod } from "./prod";
import { referBoat } from "./referBoat";
import { sum } from "./sum";

type Sizes = Readonly<Partial<Record<BoatPartDimension, E>>>;

type Dimension = BoatDimension | "leftRest" | "rightRest" | "leftLift" | "rightLift";

type Named = Readonly<Record<Dimension, E>>;

const NAMES = (Object.keys(BOAT_UNITS) as BoatDimension[]).filter(
  (name): name is BoatPartDimension => name !== "thwarts",
);

const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  ...BOAT_UNITS,
  leftRest: "degrees",
  rightRest: "degrees",
  leftLift: "degrees",
  rightLift: "degrees",
};

const own = (name: Dimension) => AutoMovieArchetypeMeasure.quantity<Dimension>(name);

const RIGHT_LOCK = AutoMovieArchetypeMeasure.sum<Dimension>([
  AutoMovieArchetypeMeasure.difference<Dimension>(own("depth"), own("draft")),
  own("lock"),
]);

const LOCK = {
  left: AutoMovieArchetypeMeasure.sum<Dimension>([RIGHT_LOCK, own("lockStep")]),
  right: RIGHT_LOCK,
};

const LEFT = oarHang<Dimension>("leftRest", LOCK.left);

const RIGHT = oarHang<Dimension>("rightRest", LOCK.right);

const HANG = {
  leftRest: LEFT.rest,
  leftLift: LEFT.lift,
  rightRest: RIGHT.rest,
  rightLift: RIGHT.lift,
};

function midpointOf(entry: { readonly value?: number; readonly minimum?: number; readonly maximum?: number }): number | undefined {
  if (typeof entry.value === "number") return entry.value;
  if (typeof entry.minimum === "number" && typeof entry.maximum === "number") {
    return 0.5 * (entry.minimum + entry.maximum);
  }
  return undefined;
}

function middled(bands: Readonly<Partial<Record<BoatDimension, { readonly value?: number; readonly minimum?: number; readonly maximum?: number }>>>): Sizes {
  const out: Partial<Record<BoatPartDimension, number>> = {};
  for (const [k, b] of Object.entries(bands)) {
    if (k === "thwarts" || b === undefined) continue;
    const m = midpointOf(b);
    if (m !== undefined) out[k as BoatPartDimension] = m;
  }
  return out;
}

/** Declare an open boat (rowboat, canoe, launch or authored form) as a pure two-layer assembly. */
export function declareBoatPart(params: IBoatPartInput = { kind: "rowboat" }): IAutoMoviePartAssembly {
  const form: IBoatForm = params.kind === "own" ? params.form : BOAT_FORMS[params.kind];
  const colors: Readonly<Record<BoatColored, string>> = { ...BOAT_COLORS, ...params.colors };
  const drawings = params.drawings;
  const asked: number = ("thwarts" in params ? params.thwarts : undefined) ?? BOAT_LAUNCH.thwarts;
  const oars = "oars" in params ? params.oars : undefined;
  const oared = form.rowing !== "paddles" && oars !== "none";

  const stated: Partial<Record<BoatPartDimension, E>> = {};
  for (const name of NAMES) stated[name] = params[name];

  const measuredDraft =
    params.kind === "rowboat" && params.model === "whitehall17"
      ? params.measurements?.whitehall17?.draft
      : undefined;
  const { thwarts: _count, ...reference } = referBoat(form);
  const { figures, model } = published(params, form);
  const defaults = boatFittings<E>(
    { ...reference, ...figures, ...(measuredDraft === undefined ? {} : { draft: measuredDraft }) },
    form.rowing,
    oared,
  );
  const filteredStated = boatFittings<E>(stated, form.rowing, oared);

  const isSpecimen =
    (params.kind === "rowboat" || params.kind === "canoe") && params.model === "specimen";
  const awaited: readonly Dimension[] = [
    ...(params.kind === "own" || isSpecimen ? (["length", "beam", "depth", "draft", "mass"] as const) : []),
    ...(params.kind === "rowboat" && params.model === "whitehall17" && measuredDraft === undefined ? (["draft"] as const) : []),
    ...((params.kind === "own" || isSpecimen) && form.stern === "sharp" ? (["endHeight"] as const) : []),
    ...((params.kind === "own" || isSpecimen) && form.rowing === "paddles" ? (["seatHeight"] as const) : []),
    ...(oared ? (["bladeLength", "bladeWidth"] as const) : []),
  ];

  const bindings: Record<string, E> = {};
  for (const name of awaited) bindings[name] = AutoMovieArchetypeMeasure.quantity(name);
  for (const name of NAMES) {
    const val = filteredStated[name] ?? defaults[name];
    if (val !== undefined) bindings[name] = val;
  }
  // Keep explicit unused stated dimensions visible for unread-size diagnostics.
  for (const name of NAMES) {
    if (params[name] !== undefined && bindings[name] === undefined) {
      bindings[name] = params[name]!;
    }
  }

  const draw = AutoMovieArchetypeDraw.draw<Dimension>({
    family: "boat",
    units: UNITS,
    unseeded: "midpoint",
    choices: {
      ...(model === undefined ? {} : { model }),
      ...(oars === undefined
        ? {}
        : {
            oars: AutoMovieArchetypeDraw.choice<Dimension>({
              value: oars,
              options: form.rowing === "paddles" ? {} : { fitted: {}, none: {} },
            }),
          }),
    },
    laws: { ...boatFittings(BOAT_LAWS[form.rowing], form.rowing, oared), ...(oared ? HANG : {}) },
    constraints: listBoatConstraints(form, asked, oared),
  });

  const q = (name: Dimension): E => AutoMovieArchetypeMeasure.quantity(name);
  const symbolic: Named = {
    length: q("length"), beam: q("beam"), depth: q("depth"), draft: q("draft"),
    endHeight: q("endHeight"), seatHeight: q("seatHeight"), bladeLength: q("bladeLength"),
    bladeWidth: q("bladeWidth"), mass: q("mass"), parallel: q("parallel"),
    bottomBoard: q("bottomBoard"), plank: q("plank"), post: q("post"), rail: q("rail"),
    floorWidth: q("floorWidth"), floorLength: q("floorLength"), floorBoard: q("floorBoard"),
    thwartDepth: q("thwartDepth"), seatBoard: q("seatBoard"), ledge: q("ledge"),
    transomWidth: q("transomWidth"), transomBoard: q("transomBoard"), lock: q("lock"),
    lockStep: q("lockStep"), lockAft: q("lockAft"), oarInboard: q("oarInboard"),
    oarLength: q("oarLength"), loom: q("loom"), lockBar: q("lockBar"),
    lockShank: q("lockShank"), gripDiameter: q("gripDiameter"), gripLength: q("gripLength"),
    bladeThickness: q("bladeThickness"), bladeClear: q("bladeClear"), oarSweep: q("oarSweep"),
    lockOverSeat: q("lockOverSeat"), forwardThwart: q("forwardThwart"), sternThwart: q("sternThwart"),
    bowSeatAhead: q("bowSeatAhead"), sternSeatAstern: q("sternSeatAstern"),
    thwartRoom: q("thwartRoom"), thwartBelow: q("thwartBelow"), thwarts: q("thwarts"),
    leftRest: q("leftRest"), rightRest: q("rightRest"), leftLift: q("leftLift"), rightLift: q("rightLift"),
  };

  const seats = boatSeats(form.rowing, asked, symbolic);
  if (!oared) {
    return passDrawn(declareBoatHullPart(form, seats, symbolic, colors, drawings, asked), draw, bindings);
  }
  // Hull and lock builders read disjoint keys from the same own-property snapshot.
  const fittings = drawings === undefined ? undefined : Object.fromEntries(Object.entries(drawings));
  const hull = declareBoatHullPart(
    form,
    seats,
    symbolic,
    colors,
    fittings,
    asked,
  );
  const inner = oaredBoat(
    hull,
    seats,
    symbolic,
    colors,
    fittings,
    form.rowing === "sweeps" ? asked : undefined,
  );
  return passDrawn(inner, draw, bindings);
}

function oaredBoat(
  hull: IAutoMoviePartAssembly,
  seats: readonly IBoatSeat[],
  size: Named,
  colors: Readonly<Record<BoatColored, string>>,
  drawings: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>> | undefined,
  count?: number,
): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = {
    hull: AutoMovieArchetypePart.use(hull),
  };
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: mkPort(identityFrame(), "both"),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    hull: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "base"),
      AutoMovieArchetypePart.ref("hull", "base"),
    ),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const sites: Record<string, IAutoMoviePartRef> = {};
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("body", "base"),
  };
  for (const name of Object.keys(hull.sites ?? {})) {
    sites[name] = AutoMovieArchetypePart.ref("hull", name);
    ports[name] = AutoMovieArchetypePart.ref("hull", name);
  }
  const pairs: (readonly [string, string])[] = [];

  if (count === undefined) {
    for (const { edge, works } of seats) {
      if (works === undefined) continue;
      const names = (side: "left" | "right") => ({
        sweep: `${side}Oarlock${works}`,
        dip: `${side}Oar${works}`,
        feather: `${side}Feather${works}`,
        grip: `${side}Grip${works}`,
        tip: `${side}Tip${works}`,
      });
      for (const [side, sign, rise, rest, lift] of [
        ["left", 1, sum(size.lock, size.lockStep), size.leftRest, size.leftLift],
        ["right", -1, size.lock, size.rightRest, size.rightLift],
      ] as const) {
        addOarSide(
          uses,
          joins,
          controls,
          sites,
          bodyPorts,
          names(side),
          sign,
          [prod(0.5, sign, size.beam), LOCK[side], diff(edge, size.lockAft)],
          size,
          rise,
          rest,
          lift,
          colors,
          drawings,
        );
      }
      const left = names("left");
      const right = names("right");
      for (const k of Object.keys(left) as (keyof typeof left)[]) {
        pairs.push([left[k], right[k]]);
      }
    }
  } else {
    // Sweeps: repeat the oar pair per thwart index with a counted group.
    const seatSpec = seats[0]!;
    const gUses: Record<string, IAutoMoviePartUse> = {};
    const gJoins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
    const gControls: Record<string, IAutoMoviePartAssembly.Control> = {};
    const gSites: Record<string, IAutoMoviePartRef> = {};
    const gPorts: Record<string, IAutoMoviePartPort> = {};
    const names = (side: "left" | "right") => ({
      sweep: `${side}Oarlock${seatSpec.works ?? ""}`,
      dip: `${side}Oar${seatSpec.works ?? ""}`,
      feather: `${side}Feather${seatSpec.works ?? ""}`,
      grip: `${side}Grip${seatSpec.works ?? ""}`,
      tip: `${side}Tip${seatSpec.works ?? ""}`,
    });
    for (const [side, sign, rise, rest, lift] of [
      ["left", 1, sum(size.lock, size.lockStep), size.leftRest, size.leftLift],
      ["right", -1, size.lock, size.rightRest, size.rightLift],
    ] as const) {
      addOarSide(
        gUses,
        gJoins,
        gControls,
        gSites,
        gPorts,
        names(side),
        sign,
        [prod(0.5, sign, size.beam), LOCK[side], diff(seatSpec.edge, size.lockAft)],
        size,
        rise,
        rest,
        lift,
        colors,
        drawings,
      );
    }
    const left = names("left");
    const right = names("right");
    for (const k of Object.keys(left) as (keyof typeof left)[]) {
      pairs.push([left[k], right[k]]);
    }
    uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts));
    const assembly = AutoMovieArchetypePart.assemble({
      base: "body",
      uses,
      joins,
      forwardGroups: ["hull"],
      ports,
      sites,
      controls,
      groups: [
        {
          index: "bench",
          count: { name: "thwarts", value: count, least: 1, reason: "A crew with sweeps sits on a thwart." },
          each: {
            uses: gUses,
            joins: gJoins,
            controls: gControls,
            sites: gSites,
            childPorts: { body: gPorts },
          },
        },
      ],
    });
    return assembly;
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts));
  const assembly = AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({ id: "leftRightOars", across: "x", pairs })],
    },
  });
  return levelOars(assembly, size.lockStep);
}

function published(params: IBoatPartInput, form: IBoatForm): {
  readonly figures: Sizes;
  readonly model?: IAutoMovieModelChoice<Dimension>;
} {
  switch (params.kind) {
    case "rowboat":
      if (params.model === "specimen") {
        return { figures: middled(BOAT_BLADE_BANDS) };
      }
      return {
        figures: middled(BOAT_BANDS.rowboat),
        model: AutoMovieArchetypeDraw.choice<Dimension>({
          value: params.model ?? "whitehallSkiff",
          options: Object.fromEntries(
            Object.entries(BOAT_MODELS.rowboat).map(
              ([name, { bladeLength: _l, bladeWidth: _w, ...figures }]) => [
                name,
                {
                  figures,
                  ...(name === "whitehall17"
                    ? {
                        limits: {
                          draft: {
                            unit: "m" as const,
                            minimum: 0,
                            maximum: null,
                            open: "minimum" as const,
                            required: true,
                            source: "whitehall17 awaits measured draft",
                          },
                        },
                      }
                    : {}),
                },
              ],
            ),
          ),
        }),
      };
    case "canoe": {
      if (params.model === "specimen") {
        return { figures: {} };
      }
      const hulls = Object.keys(BOAT_MODELS.canoe) as BoatCanoeModel[];
      return {
        figures: middled(BOAT_BANDS.canoe),
        model: AutoMovieArchetypeDraw.choice<Dimension>({
          value: params.model ?? "discovery169",
          options: Object.fromEntries(
            hulls.map((name) => {
              const { layups, ...figures } = BOAT_MODELS.canoe[name];
              const layup = AutoMovieArchetypeDraw.choice<Dimension>({
                value: params.layup ?? BOAT_LAYUPS[name],
                options: Object.fromEntries(
                  Object.entries(layups).map(([key, mass]) => [key, { figures: { mass } }]),
                ),
              });
              return [name, { figures, choices: { layup } }];
            }),
          ),
        }),
      };
    }
    case "launch":
      return { figures: middled(BOAT_BANDS.launch) };
    case "own":
      return { figures: form.rowing === "sculls" ? middled(BOAT_BLADE_BANDS) : {} };
  }
}
