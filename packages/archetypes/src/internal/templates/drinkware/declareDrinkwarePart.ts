import { DRINKWARE_REFERENCE } from "./DRINKWARE_REFERENCE";
import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartOutput,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { AutoMovieArchetypeContainer } from "../../../templates/mechanisms/AutoMovieArchetypeContainer";
import type { AutoMovieArchetypeDrinkware } from "../../../templates/props/AutoMovieArchetypeDrinkware";
import { DRINKWARE_FORMS } from "./tableware-geometry/DRINKWARE_FORMS";
import { DRINKWARE_MODELS } from "./tableware-geometry/DRINKWARE_MODELS";
import { DRINKWARE_UNITS } from "./tableware-geometry/DRINKWARE_UNITS";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Dimension = AutoMovieArchetypeDrinkware.Dimension;
type Form = AutoMovieArchetypeDrinkware.IForm;
type Frame = AutoMovieArchetypeContact.Site["frame"];
type Station = {
  readonly y: M;
  readonly outer: M;
  readonly inner: M;
  readonly ellipse?: {
    readonly widest: "start" | "finish";
    readonly degrees: M;
    readonly intervals: number;
  };
};

const half = (value: M): M => AutoMovieArchetypeMeasure.product([0.5, value]);
const diff = (from: M, away: M): M => AutoMovieArchetypeMeasure.difference(from, away);
const add = (a: M, b: M): M => AutoMovieArchetypeMeasure.sum([a, b]);
const mul = (a: M, b: M): M => AutoMovieArchetypeMeasure.product([a, b]);

const shareLimit = (
  source: string,
  open?: "minimum" | "both",
): IAutoMovieModelLimit<Dimension> => AutoMovieArchetypeDraw.limitRange<Dimension>(
  "",
  0,
  1,
  source,
  { required: true, ...(open === undefined ? {} : { open }) },
);

const DRINKWARE_CONSTRAINTS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { diameter: 1, wall: -2 },
    minimum: 0,
    reason: "Vessel walls must fit inside the body diameter.",
  }),
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { floorDiameter: 1, wall: -2 },
    minimum: 0,
    reason: "Vessel walls must fit inside the floor's diameter.",
  }),
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { rimDiameter: 1, wall: -2 },
    minimum: 0,
    reason: "Vessel walls must fit inside the rim's diameter.",
  }),
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { neckDiameter: 1, wall: -2 },
    minimum: 0,
    reason: "Bottle neck walls must fit inside the neck diameter.",
  }),
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { diameter: 1, floorDiameter: -1 },
    minimum: 0,
    reason: "The hand closes round the diameter, and the floor is no wider.",
  }),
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { diameter: 1, rimDiameter: -1 },
    minimum: 0,
    reason: "The hand closes round the diameter, and the rim is no wider.",
  }),
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { diameter: 1, neckDiameter: -1 },
    minimum: 0,
    reason: "A bottle's shoulder closes to its neck.",
  }),
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { height: 1, wall: -2 },
    minimum: 0,
    reason: "The wall stands on the floor.",
  }),
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { neckHeight: 1, wall: 2, height: -1 },
    maximum: 0,
    reason: "Bottle neck and wall thickness must fit inside the total height.",
  }),
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { wall: 1, stemLength: -1 },
    maximum: 0,
    reason: "Wine glass foot thickness must fit inside the stem length.",
  }),
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { stemLength: 1, wall: 2, height: -1 },
    maximum: 0,
    reason: "Wine glass stem and bowl floor must fit inside the total height.",
  }),
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { floorDiameter: 1, stemDiameter: -1 },
    minimum: 0,
    reason: "The bowl's floor lies on its stem.",
  }),
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { baseDiameter: 1, stemDiameter: -1 },
    minimum: 0,
    reason: "The foot is wider than its stem.",
  }),
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { stemLength: 1, neckHeight: 1, wall: 2, height: -1 },
    maximum: 0,
    reason: "The body stands between its stem and its neck.",
  }),
  AutoMovieArchetypeDraw.constraint<Dimension>({
    terms: { height: 1, wall: -2, handleLoop: -1, handleDiameter: -1 },
    minimum: 0,
    reason: "Both ends of the handle's loop meet the wall.",
  }),
];

const SETTLED_DIMENSIONS: readonly Dimension[] = [
  "mass",
  "fullContents",
  "fill",
  "level",
  "belly",
];

const DIMENSION_KEYS: readonly Dimension[] = Object.keys(DRINKWARE_UNITS) as Dimension[];

function ownDimensions({ outline, handle, stem }: Form): Dimension[] {
  const when = (has: boolean, ...items: readonly Dimension[]): readonly Dimension[] =>
    has ? items : [];
  return [
    "height",
    "diameter",
    "wall",
    "mass",
    "fullContents",
    "fill",
    "level",
    ...when(outline !== "shoulder", "floorDiameter"),
    ...when(outline === "straight" || outline === "belly", "rimDiameter"),
    ...when(outline === "belly" || outline === "shoulder", "belly"),
    ...when(outline === "shoulder", "neckDiameter", "neckHeight"),
    ...when(handle, "handleDiameter", "handleOpening", "handleLoop"),
    ...when(stem, "stemLength", "stemDiameter", "baseDiameter"),
  ];
}

function buildStations(
  form: Form,
  belly: M,
  bodyHeight: M,
  floorRadius: M,
  outerRadius: M,
  endRadius: M,
  wall: M,
): readonly Station[] {
  const { outline, opens = 30, closes = 60 } = form;
  const bottom = { y: 0 as M, outer: floorRadius, inner: diff(floorRadius, wall) };
  const top = { y: bodyHeight, outer: endRadius, inner: diff(endRadius, wall) };
  if (outline === "straight") return [bottom, top];
  const foot: Station = outline === "shoulder"
    ? bottom
    : {
        ...bottom,
        ellipse: { widest: "finish", degrees: diff(90, opens), intervals: 4 },
      };
  if (outline === "opening") return [foot, top];
  return [
    foot,
    {
      y: mul(belly, bodyHeight),
      outer: outerRadius,
      inner: diff(outerRadius, wall),
      ellipse: { widest: "start", degrees: closes, intervals: 3 },
    },
    top,
  ];
}

function buildDrinkwareDraw(
  params: AutoMovieArchetypeDrinkware.IPartParams,
  form: Form,
  reference: Readonly<Partial<Record<Dimension, number>>>,
  filled: boolean,
  hasKind: boolean,
  hasModel: boolean,
): ReturnType<typeof AutoMovieArchetypeDraw.draw<Dimension>> {
  const own = ownDimensions(form);
  const fixed: Partial<Record<Dimension, number>> = {};
  for (const key of DIMENSION_KEYS) {
    if (key === "level" && !filled && params.fill === 0) continue;
    const raw = key === "mass" ? (params.mass ?? params.kg) : params[key];
    const value = raw !== undefined
      ? raw
      : (hasModel && (key === "height" || key === "diameter" || key === "mass")
          ? undefined
          : reference[key]);
    if (typeof value === "number") fixed[key] = value;
  }
  const upright = (["floorDiameter", "rimDiameter"] as const).filter(
    (size) => form.outline === "straight" && params[size] === undefined,
  );
  const laws: Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>> = {};
  for (const size of upright) {
    laws[size] = {
      operator: "*",
      left: 1,
      right: AutoMovieArchetypeMeasure.quantity<Dimension>("diameter"),
    };
  }
  if (filled && params.level === undefined) {
    laws.level = {
      operator: "*",
      left: form.full,
      right: AutoMovieArchetypeMeasure.quantity<Dimension>("fill"),
    };
  }
  const hasBeerModelChoice = hasKind && params.kind === "beerBottle";
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {};
  for (const size of own) {
    if (SETTLED_DIMENSIONS.includes(size)) continue;
    if (upright.some((open) => open === size)) continue;
    if ((hasModel || hasBeerModelChoice) && (size === "height" || size === "diameter")) continue;
    limits[size] = AutoMovieArchetypeDraw.limitPositive<Dimension>(
      DRINKWARE_UNITS[size],
      `The vessel has a ${size}.`,
    );
  }
  if (!hasModel && !hasBeerModelChoice) {
    limits.mass = AutoMovieArchetypeDraw.limitPositive<Dimension>("kg", "Weigh the empty vessel.");
  }
  if (filled || params.fullContents !== undefined) {
    limits.fullContents = AutoMovieArchetypeDraw.limitPositive<Dimension>("kg", "Weigh a full charge.");
  }
  if (params.fill !== undefined) {
    limits.fill = shareLimit("a share of the capacity, from empty to full");
  }
  if (own.includes("belly")) {
    limits.belly = shareLimit("The body is widest between its floor and its upper end.", "both");
  }
  const forbidden: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {};
  for (const key of DIMENSION_KEYS) {
    if (!own.includes(key)) {
      forbidden[key] = {
        unit: DRINKWARE_UNITS[key],
        minimum: null,
        maximum: -1,
        source: "Not part of this vessel form.",
      };
    }
  }
  const choices: Record<string, {
    readonly value: string;
    readonly options: Readonly<Record<string, {
      readonly limits?: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>;
      readonly figures?: Readonly<Partial<Record<Dimension, number>>>;
    }>>;
  }> = {
    parts: {
      value: "own",
      options: {
        own: { limits: forbidden },
      },
    },
    contents: {
      value: filled ? "drink" : "empty",
      options: {
        empty: {},
        drink: {
          limits: {
            level: shareLimit("The drink stands inside the body.", "minimum"),
          },
        },
      },
    },
  };
  if (hasKind && params.kind === "beerBottle") {
    const models = DRINKWARE_MODELS.beerBottle;
    const options: Record<string, {
      readonly figures?: Readonly<Partial<Record<Dimension, number>>>;
      readonly limits?: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>;
    }> = {
      specimen: {
        limits: {
          height: AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "Measure the vessel's height."),
          diameter: AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "Measure the vessel's body."),
          mass: AutoMovieArchetypeDraw.limitPositive<Dimension>("kg", "Weigh the empty vessel."),
        },
      },
    };
    for (const [name, row] of Object.entries(models)) {
      options[name] = { figures: row };
    }
    choices.model = {
      value: params.model ?? "oi30416",
      options,
    };
  }
  const drawData = AutoMovieArchetypeDraw.draw<Dimension>({
    family: "drinkware",
    units: DRINKWARE_UNITS,
    fixed,
    ...(Object.keys(laws).length > 0 ? { laws } : {}),
    limits,
    constraints: DRINKWARE_CONSTRAINTS,
    choices,
  });
  return drawData;
}

function buildHandleDrawing(
  stations: readonly (readonly [number, number])[],
): AutoMovieArchetypeFinish.Drawing {
  return AutoMovieArchetypeFinish.turned({ meridian: stations });
}

function buildRingDrawing(
  neck: boolean,
): AutoMovieArchetypeFinish.Drawing {
  return AutoMovieArchetypeFinish.ring({
    section: [
      [1, 0],
      ...(neck
        ? [
            [1, 0.78] as const,
            [0.83, 0.81] as const,
            [0.83, 0.84] as const,
            [1, 0.87] as const,
          ]
        : []),
      [1, 0.986],
      [0.933, 0.993],
      [0.75, 0.998],
      [0.5, 1],
      [0.25, 0.998],
      [0.067, 0.993],
      [0, 0.986],
      [0, 0],
    ],
  });
}

function buildBaseDrawing(
  stemmed: boolean,
  bearing: M,
  wall: M,
  top: M,
): IAutoMoviePartLeaf["drawing"] {
  const heel: M = stemmed ? bearing : diff(bearing, mul(0.75, wall));
  const upper: M = stemmed ? top : bearing;
  const shoulder: M = diff(bearing, mul(0.25, diff(bearing, stemmed ? upper : heel)));
  return AutoMovieArchetypeSketch.revolve([
    { x: heel, y: mul(-0.5, wall) },
    { x: shoulder, y: 0 },
    { x: upper, y: half(wall) },
  ]);
}

function vesselMatter(
  matter: AutoMovieArchetypeMatter.Kind,
  color: string,
  opacity: number,
  shared: boolean,
): AutoMovieArchetypeMatter.ManyMatter {
  const base = shared
    ? AutoMovieArchetypeMatter.shared(matter)
    : AutoMovieArchetypeMatter.weighed(matter);
  return {
    ...base,
    color,
    roughness: 0.8,
    opacity,
  };
}

/**
 * Pure two-layer drinkware declaration composing turned solids/tubes, bars,
 * cavity filling, optional fracture/fragments, and declarative draw laws.
 */
export function declareDrinkwarePart(
  params: AutoMovieArchetypeDrinkware.IPartParams = {},
): IAutoMoviePartAssembly {
  const referenceTable: typeof AutoMovieArchetypeDrinkware.REFERENCE = DRINKWARE_REFERENCE;
  const hasForm = params.form !== undefined;
  const kind: AutoMovieArchetypeDrinkware.Kind = params.kind ?? "mug";
  const form: Form = params.form ?? DRINKWARE_FORMS[kind];
  const model = params.model ?? "oi30416";
  const catalogRow =
    !hasForm && kind === "beerBottle" && model !== "specimen"
      ? DRINKWARE_MODELS.beerBottle[model]
      : undefined;
  const hasModel = catalogRow !== undefined;
  const reference: Readonly<Partial<Record<Dimension, number>>> = hasForm
    ? {}
    : {
        ...referenceTable[kind],
        ...(catalogRow ?? {}),
      };

  const matterKind: AutoMovieArchetypeMatter.Kind =
    params.matter ?? (form.material as AutoMovieArchetypeMatter.Kind);
  const vesselColor = params.colors?.vessel ?? form.color;
  const drinkColor = params.colors?.drink ?? form.drinkColor;

  const statedMass: M | undefined = params.kg ?? params.mass;
  const own = ownDimensions(form);
  let matchesReference = !hasForm && params.matter === undefined && params.handle === undefined;
  if (matchesReference) {
    for (const key of own) {
      if (SETTLED_DIMENSIONS.includes(key)) continue;
      const value = params[key as Exclude<AutoMovieArchetypeDrinkware.PartDimension, "mass">];
      if (value !== undefined && value !== reference[key]) {
        matchesReference = false;
        break;
      }
    }
  }
  const refMass: number | undefined = matchesReference ? reference.mass : undefined;
  const totalKg: M | undefined = statedMass ?? refMass;
  const useShared = totalKg !== undefined;
  const solidMatter = vesselMatter(matterKind, vesselColor, form.opacity, useShared);

  const pick = (key: Exclude<AutoMovieArchetypeDrinkware.PartDimension, "mass">): M =>
    params[key] ?? reference[key] ?? AutoMovieArchetypeMeasure.quantity<Dimension>(key);

  const necked = form.outline === "shoulder";
  const stemmed = form.stem;
  const handled = form.handle;
  const filled = params.fill !== undefined && params.fill !== 0;

  const height: M = pick("height");
  const diameter: M = pick("diameter");
  const wall: M = pick("wall");
  const radius: M = half(diameter);
  const floorDiameter: M =
    form.outline === "straight" && params.floorDiameter === undefined
      ? diameter
      : pick("floorDiameter");
  const rimDiameter: M =
    form.outline === "straight" && params.rimDiameter === undefined
      ? diameter
      : form.outline === "opening"
        ? diameter
        : pick("rimDiameter");
  const floorRadius: M = necked ? radius : half(floorDiameter);
  const neckDiameter: M = necked ? pick("neckDiameter") : diameter;
  const neckHeight: M = necked ? pick("neckHeight") : 0;
  const endRadius: M = necked ? half(neckDiameter) : half(rimDiameter);
  const belly: M = form.outline === "belly" || necked ? pick("belly") : 1;
  const stemLength: M = stemmed ? pick("stemLength") : 0;
  const stemDiameter: M = stemmed ? pick("stemDiameter") : 0;
  const baseDiameter: M = stemmed ? pick("baseDiameter") : floorDiameter;
  const handleDiameter: M = handled ? pick("handleDiameter") : 0;
  const handleOpening: M = handled ? pick("handleOpening") : 0;
  const handleLoop: M = handled ? pick("handleLoop") : 0;

  const baseY: M = stemmed ? stemLength : 0;
  const belowNeck: M = necked ? diff(height, neckHeight) : height;
  const rise: M = stemmed ? diff(belowNeck, baseY) : belowNeck;
  const bodyHeight: M = diff(rise, wall);
  const stations = buildStations(form, belly, bodyHeight, floorRadius, radius, endRadius, wall);
  const highDetail = params.detail === "high";

  const identity: Frame = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const roundFacing = (xyz: readonly [M, M, M]): Frame =>
    AutoMovieArchetypeLocalFrame.facing(xyz, [-1, 0, 0], [0, 1, 0]);
  const downFacing = (y: M): Frame =>
    AutoMovieArchetypeLocalFrame.turns([0, y, 0], [{ axis: "x", degrees: 180 }]);

  // Bottom disc sits at y = 0 (or y = stemLength when stemmed)
  const bottomLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
    matter: solidMatter,
    stations: [
      { y: 0, radius: floorRadius },
      { y: wall, radius: floorRadius },
    ],
    ...(highDetail && !stemmed
      ? { drawing: buildBaseDrawing(false, floorRadius, wall, floorRadius) }
      : {}),
  });

  const rimInner: M = diff(endRadius, wall);
  const lipRadius: M = diff(endRadius, half(wall));
  const bodyGripY: M = mul(necked ? mul(0.5, belly) : 0.5, bodyHeight);
  const bodyGripLength: M = necked ? mul(belly, bodyHeight) : bodyHeight;
  const bodyLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...solidMatter,
      shape: {
        type: "tube",
        stations,
      },
    },
    ports: {
      base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
      top: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, bodyHeight, 0], []), "support"),
    },
    sites: {
      body: AutoMovieArchetypeContact.grip({
        frame: roundFacing([0, bodyGripY, 0]),
        length: bodyGripLength,
        radius,
      }),
      ...(!necked
        ? {
            lip: AutoMovieArchetypeContact.of({
              frame: AutoMovieArchetypeLocalFrame.facing([0, bodyHeight, lipRadius], [0, 1, 0], [1, 0, 0]),
              shape: { type: "point" },
            }),
            mouth: AutoMovieArchetypeContact.mouth({
              frame: AutoMovieArchetypeLocalFrame.turns([0, bodyHeight, 0], []),
              radius: rimInner,
            }),
            edge: AutoMovieArchetypeContact.round({
              frame: AutoMovieArchetypeLocalFrame.turns([0, bodyHeight, 0], []),
              radius: lipRadius,
              thickness: wall,
            }),
          }
        : {}),
      inside: AutoMovieArchetypeContact.inside({
        frame: identity,
        radius: diff(floorRadius, wall),
      }),
    },
    ...(highDetail && !necked ? { drawing: buildRingDrawing(false) } : {}),
  });

  const uses: Record<string, IAutoMoviePartUse> = {
    bottom: AutoMovieArchetypePart.use(bottomLeaf),
    body: AutoMovieArchetypePart.use(bodyLeaf),
  };
  const joins: Record<string, IAutoMoviePartFixed> = {};
  const publishedSites: Record<string, IAutoMoviePartAssembly.IRef> = {
    body: AutoMovieArchetypePart.ref("body", "body"),
    inside: AutoMovieArchetypePart.ref("body", "inside"),
  };
  const publishedPorts: Record<string, IAutoMoviePartAssembly.IRef> = {
    base: AutoMovieArchetypePart.ref("root", "base"),
    top: AutoMovieArchetypePart.ref(necked ? "neck" : "body", necked ? "top" : "top"),
  };

  const rootPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    bottomAt: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.turns([0, baseY, 0], []),
      "support",
    ),
  };

  // Stem & foot for wineGlass and stemmed custom forms
  if (stemmed) {
    const footRadius: M = half(baseDiameter);
    const stemRadius: M = half(stemDiameter);
    const stemBarHeight: M = diff(stemLength, wall);
    const footLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
      matter: solidMatter,
      stations: [
        { y: 0, radius: footRadius },
        { y: wall, radius: footRadius },
      ],
      ...(highDetail ? { drawing: buildBaseDrawing(true, footRadius, wall, stemRadius) } : {}),
    });
    const stemLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
      matter: solidMatter,
      stations: [
        { y: 0, radius: stemRadius },
        { y: stemBarHeight, radius: stemRadius },
      ],
      grips: {
        stem: {
          at: half(stemBarHeight),
          length: stemBarHeight,
          radius: stemRadius,
        },
      },
      ...(highDetail
        ? {
            drawing: buildHandleDrawing([
              [1, 0],
              [0.91, 0.03],
              [0.86, 0.08],
              [0.85, 0.18],
              [0.85, 0.82],
              [0.87, 0.92],
              [0.93, 0.97],
              [1, 1],
            ]),
          }
        : {}),
    });
    uses.foot = AutoMovieArchetypePart.use(footLeaf);
    uses.stem = AutoMovieArchetypePart.use(stemLeaf);
    joins.foot = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "base"),
      AutoMovieArchetypePart.ref("foot", "base"),
    );
    joins.stem = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("foot", "top"),
      AutoMovieArchetypePart.ref("stem", "base"),
    );
    joins.bottom = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("stem", "top"),
      AutoMovieArchetypePart.ref("bottom", "base"),
    );
    publishedSites.stem = AutoMovieArchetypePart.ref("stem", "stem");
    publishedSites.rest = AutoMovieArchetypePart.ref("root", "rest");
  } else {
    joins.bottom = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "base"),
      AutoMovieArchetypePart.ref("bottom", "base"),
    );
    publishedSites.rest = AutoMovieArchetypePart.ref("root", "rest");
  }

  joins.body = AutoMovieArchetypePart.fixed(
    AutoMovieArchetypePart.ref("bottom", "top"),
    AutoMovieArchetypePart.ref("body", "base"),
  );

  // Neck for bottles / shouldered vessels
  if (necked) {
    const neckInner: M = diff(endRadius, wall);
    const neckLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
      element: {
        ...solidMatter,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: endRadius, inner: neckInner },
            { y: neckHeight, outer: endRadius, inner: neckInner },
          ],
        },
      },
      ports: {
        base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
        top: AutoMovieArchetypeLocalFrame.port(
          AutoMovieArchetypeLocalFrame.turns([0, neckHeight, 0], []),
          "support",
        ),
      },
      sites: {
        neck: AutoMovieArchetypeContact.grip({
          frame: roundFacing([0, half(neckHeight), 0]),
          length: neckHeight,
          radius: endRadius,
        }),
        mouth: AutoMovieArchetypeContact.mouth({
          frame: AutoMovieArchetypeLocalFrame.turns([0, neckHeight, 0], []),
          radius: neckInner,
        }),
        lip: AutoMovieArchetypeContact.of({
          frame: AutoMovieArchetypeLocalFrame.facing([0, neckHeight, lipRadius], [0, 1, 0], [1, 0, 0]),
          shape: { type: "point" },
        }),
        edge: AutoMovieArchetypeContact.round({
          frame: AutoMovieArchetypeLocalFrame.turns([0, neckHeight, 0], []),
          radius: lipRadius,
          thickness: wall,
        }),
      },
      ...(highDetail ? { drawing: buildRingDrawing(true) } : {}),
    });
    uses.neck = AutoMovieArchetypePart.use(neckLeaf);
    joins.neck = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "top"),
      AutoMovieArchetypePart.ref("neck", "base"),
    );
    publishedSites.neck = AutoMovieArchetypePart.ref("neck", "neck");
    publishedSites.mouth = AutoMovieArchetypePart.ref("neck", "mouth");
    publishedSites.lip = AutoMovieArchetypePart.ref("neck", "lip");
    publishedSites.edge = AutoMovieArchetypePart.ref("neck", "edge");
  } else {
    publishedSites.mouth = AutoMovieArchetypePart.ref("body", "mouth");
    publishedSites.lip = AutoMovieArchetypePart.ref("body", "lip");
    publishedSites.edge = AutoMovieArchetypePart.ref("body", "edge");
  }

  // Handle: built-in loop or caller-supplied slot
  let handleSlot: AutoMovieArchetypeContainer.ISlot | undefined;
  const handleMidY: M = add(baseY, half(rise));
  if (handled && params.handle === undefined) {
    const barRadius: M = half(handleDiameter);
    const barX: M = add(add(radius, handleOpening), barRadius);
    const lift: M = half(add(handleLoop, handleDiameter));
    const lowY: M = diff(handleMidY, lift);
    const highY: M = add(handleMidY, lift);
    const attachX: M = form.outline === "opening"
      ? diff(half(add(floorRadius, radius)), wall)
      : diff(radius, wall);

    const barLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeBar.between({
      matter: solidMatter,
      from: [barX, lowY, 0],
      to: [barX, highY, 0],
      radius: barRadius,
      round: true,
    });
    const postDrawing = highDetail
      ? buildHandleDrawing([[1, 0], [1, 0.08], [0.91, 0.23], [0.88, 0.55], [0.94, 0.83], [1, 1]])
      : undefined;
    const lowPostLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeBar.between({
      matter: solidMatter,
      from: [attachX, lowY, 0],
      to: [barX, lowY, 0],
      radius: barRadius,
      ...(postDrawing === undefined ? {} : { drawing: postDrawing }),
    });
    const highPostLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeBar.between({
      matter: solidMatter,
      from: [attachX, highY, 0],
      to: [barX, highY, 0],
      radius: barRadius,
      ...(postDrawing === undefined ? {} : { drawing: postDrawing }),
    });
    uses.handle = AutoMovieArchetypePart.use(barLeaf);
    uses["handle-low"] = AutoMovieArchetypePart.use(lowPostLeaf);
    uses["handle-high"] = AutoMovieArchetypePart.use(highPostLeaf);
    joins.handle = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "base"),
      AutoMovieArchetypePart.ref("handle", "base"),
    );
    joins["handle-low"] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "base"),
      AutoMovieArchetypePart.ref("handle-low", "base"),
    );
    joins["handle-high"] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "base"),
      AutoMovieArchetypePart.ref("handle-high", "base"),
    );
    rootPorts.handleGrip = AutoMovieArchetypeLocalFrame.port(identity, "support");
    publishedSites.grip = AutoMovieArchetypePart.ref("root", "grip");
  } else if (params.handle !== undefined) {
    const waistX: M = form.outline === "straight" ? radius : half(add(floorRadius, endRadius));
    rootPorts.handleMount = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.facing([waistX, handleMidY, 0], [1, 0, 0], [0, 1, 0]),
      "support",
    );
    handleSlot = {
      part: params.handle,
      demand: { mount: "base", sites: { grip: { surface: "point" } } },
      at: AutoMovieArchetypePart.ref("vessel", "handleMount"),
      publish: { sites: { grip: "grip" } },
    };
  }

  // Root frame carries rest, leftGrip, rightGrip, and built-in grip site when handled
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    rest: AutoMovieArchetypeContact.rest({
      frame: downFacing(0),
      radius: stemmed ? half(baseDiameter) : floorRadius,
    }),
    leftGrip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, add(baseY, add(wall, bodyGripY)), 0], [1, 0, 0], [0, 1, 0]),
      length: bodyGripLength,
      radius,
    }),
    rightGrip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, add(baseY, add(wall, bodyGripY)), 0], [-1, 0, 0], [0, 1, 0]),
      length: bodyGripLength,
      radius,
    }),
    ...(handled && params.handle === undefined
      ? {
          grip: AutoMovieArchetypeContact.handle({
            frame: AutoMovieArchetypeLocalFrame.facing(
              [add(add(radius, handleOpening), half(handleDiameter)), handleMidY, 0],
              [1, 0, 0],
              [0, 1, 0],
            ),
            length: handleLoop,
            radius: half(handleDiameter),
          }),
        }
      : {}),
  };

  publishedSites.leftGrip = AutoMovieArchetypePart.ref("root", "leftGrip");
  publishedSites.rightGrip = AutoMovieArchetypePart.ref("root", "rightGrip");

  // Keep drinkRoom as a direct child of the returned assembly so root fill output resolves it cleanly.
  const drinkRoomLeaf: IAutoMoviePartLeaf | undefined = filled
    ? AutoMovieArchetypePart.leaf({
        element: {
          shape: {
            type: "tube",
            stations: [
              ...stations.map(({ y, inner, ellipse }) => ({
                y,
                outer: inner,
                ...(ellipse === undefined ? {} : { ellipse }),
              })),
              ...(necked
                ? [{ y: add(bodyHeight, neckHeight), outer: diff(endRadius, wall) }]
                : []),
            ],
          },
          weight: { type: "drawing" },
          color: drinkColor,
          roughness: 0.8,
        },
        ports: {
          base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
        },
      })
    : undefined;
  const fillOutputs: IAutoMoviePartOutput[] = [];
  if (filled) {
    rootPorts.drinkAt = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.turns([0, add(baseY, wall), 0], []),
      "support",
    );
    const fillExpr: M = params.fill!;
    const levelExpr: M = params.level ?? mul(form.full, fillExpr);
    const fullContentsExpr: M = params.fullContents ?? 0;
    fillOutputs.push({
      channel: "filling",
      factor: 1,
      to: {
        type: "fill",
        part: "drinkRoom",
        depth: mul(levelExpr, bodyHeight),
        mass: mul(fullContentsExpr, fillExpr),
      },
    });
  }

  uses.root = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(rootPorts, rootSites));

  const draw = buildDrinkwareDraw(params, form, reference, filled, !hasForm, hasModel);
  const rig: IAutoMoviePartAssembly["rig"] = filled
    ? {
        channels: [
          { id: "filling", unit: "share", range: { least: -1, most: 1 }, rest: 0 },
        ],
      }
    : undefined;

  const extraUses: Record<string, IAutoMoviePartUse> = {
    ...uses,
    ...(drinkRoomLeaf === undefined ? {} : { drinkRoom: AutoMovieArchetypePart.use(drinkRoomLeaf) }),
  };
  const extraJoins: Record<string, IAutoMoviePartFixed> = {
    ...joins,
    ...(drinkRoomLeaf === undefined
      ? {}
      : {
          drinkRoom: AutoMovieArchetypePart.fixed(
            AutoMovieArchetypePart.ref("root", "drinkAt"),
            AutoMovieArchetypePart.ref("drinkRoom", "base"),
          ),
        }),
  };

  if (handleSlot !== undefined) {
    // Compose through AutoMovieArchetypeContainer when a replaceable handle slot is mounted.
    const container = AutoMovieArchetypeContainer.part({
      base: "vessel",
      body: AutoMovieArchetypePart.assemble({
        base: "root",
        uses,
        joins,
        ports: {
          ...publishedPorts,
          handleMount: AutoMovieArchetypePart.ref("root", "handleMount"),
          ...(filled ? { drinkAt: AutoMovieArchetypePart.ref("root", "drinkAt") } : {}),
        },
        sites: publishedSites,
      }),
      handle: handleSlot,
      ...(params.fracture === undefined
        ? {}
        : {
            fracture: params.fracture,
            fragments: [{ id: "shards", uses: ["vessel/body", "vessel/bottom"], sites: ["body"] }],
          }),
      draw,
      ground: AutoMovieArchetypePart.ground({ stands: true }),
      publish: {
        ports: Object.fromEntries(
          Object.keys(publishedPorts).map((key) => [key, AutoMovieArchetypePart.ref("vessel", key)]),
        ),
        sites: Object.fromEntries(
          Object.keys(publishedSites).map((key) => [key, AutoMovieArchetypePart.ref("vessel", key)]),
        ),
        ...(totalKg === undefined ? {} : { totalKg }),
        ...(rig === undefined ? {} : { rig }),
      },
    });
    if (drinkRoomLeaf === undefined) return { ...container, acoustic: form.acoustic };
    return {
      ...container,
      acoustic: form.acoustic,
      uses: { ...container.uses, drinkRoom: AutoMovieArchetypePart.use(drinkRoomLeaf) },
      joins: {
        ...container.joins,
        drinkRoom: AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("vessel", "drinkAt"),
          AutoMovieArchetypePart.ref("drinkRoom", "base"),
        ),
      },
      outputs: fillOutputs,
    };
  }

  return {
    ...AutoMovieArchetypePart.assemble({
      base: "root",
      uses: extraUses,
      joins: extraJoins,
      ports: publishedPorts,
      sites: publishedSites,
      ...(totalKg === undefined ? {} : { totalKg }),
      ...(rig === undefined ? {} : { rig }),
      ...(params.fracture === undefined
        ? {}
        : {
            flight: AutoMovieArchetypeMatter.fracture(params.fracture),
            fragments: [{ id: "shards", uses: ["body", "bottom"], sites: ["body"] }],
          }),
      ...(fillOutputs.length === 0 ? {} : { outputs: fillOutputs }),
      draw,
      ground: AutoMovieArchetypePart.ground({ stands: true }),
    }),
    acoustic: form.acoustic,
  };
}
