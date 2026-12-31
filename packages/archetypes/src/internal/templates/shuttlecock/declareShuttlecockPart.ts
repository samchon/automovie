import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeShuttlecock } from "../../../templates/sport/AutoMovieArchetypeShuttlecock";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const FEATHERS = 16;
const COLORS = { cork: "#ead9b8", quill: "#e9e2d0", vane: "#f4f1e9" } as const;
const IDENTITY = { type: "turns", xyz: [0, 0, 0], turns: [] } as const;

function leafAndJoin(
  base: string,
  name: string,
  shape: Shape,
  origin: P,
  material: string,
  color: string,
  weight: NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["weight"]>,
  drawing?: IAutoMoviePartLeaf["drawing"],
): { readonly use: ReturnType<typeof AutoMovieArchetypePart.use>; readonly port: string; readonly join: ReturnType<typeof AutoMovieArchetypePart.fixed> } {
  const useName = `${base}/${name}`;
  const leaf = AutoMovieArchetypePart.leaf({
    element: { shape, material, color, roughness: 0.8, weight },
    ports: { origin: { frame: AutoMovieArchetypeLocalFrame.turns(origin, []), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
  return {
    use: AutoMovieArchetypePart.use(leaf),
    port: `solid/${name}`,
    join: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(base, `solid/${name}`),
      AutoMovieArchetypePart.ref(useName, "origin"),
    ),
  };
}

/** A feathered shuttlecock with sixteen feathers on a rounded cork. */
export function declareShuttlecockPart(
  input: AutoMovieArchetypeShuttlecock.IPartParams = {},
): IAutoMoviePartAssembly {
  const corkDiameter: M = input.corkDiameter ?? AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([0.025, 0.028])]);
  const corkHeight: M = input.corkHeight ?? corkDiameter;
  const featherLength: M = input.featherLength ?? AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([0.062, 0.07])]);
  const skirtDiameter: M = input.skirtDiameter ?? AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([0.058, 0.068])]);
  const quillCircle: M = input.quillCircle ?? AutoMovieArchetypeMeasure.product([0.8, corkDiameter]);
  const seatDepth: M = input.seatDepth ?? AutoMovieArchetypeMeasure.product([0.2, corkDiameter]);
  const rootWidth: M = input.rootWidth ?? 0.0024;
  const vaneLength: M = input.vaneLength ?? 0.038;
  const vaneThickness: M = input.vaneThickness ?? 0.0007;
  const vaneTipWidth: M = input.vaneTipWidth ?? 0.011;
  const massKg: M = input.massKg ?? AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([0.00474, 0.0055])]);
  const skirtMassKg: M = input.skirtMassKg ?? AutoMovieArchetypeMeasure.product([0.4, massKg]);
  const corkMassKg: M = AutoMovieArchetypeMeasure.difference(massKg, skirtMassKg);
  const colors = { ...COLORS, ...input.colors };

  const corkRadius: M = AutoMovieArchetypeMeasure.product([0.5, corkDiameter]);
  const quillRadius: M = AutoMovieArchetypeMeasure.product([0.5, quillCircle]);
  const skirtRadius: M = AutoMovieArchetypeMeasure.product([0.5, skirtDiameter]);
  const flareOut: M = AutoMovieArchetypeMeasure.difference(skirtRadius, quillRadius);
  const flare: M = AutoMovieArchetypeMeasure.asin(AutoMovieArchetypeMeasure.ratio(flareOut, featherLength));
  const seatRun: M = AutoMovieArchetypeMeasure.ratio(seatDepth, AutoMovieArchetypeMeasure.cos(flare));
  const stick: M = AutoMovieArchetypeMeasure.sum([featherLength, seatRun]);
  const rootRadius: M = AutoMovieArchetypeMeasure.product([0.5, rootWidth]);
  const tipRadius: M = AutoMovieArchetypeMeasure.product([0.5, vaneThickness]);
  const vaneWidth: M = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([rootWidth, vaneTipWidth])]);
  const vaneOffset: M = AutoMovieArchetypeMeasure.difference(
    AutoMovieArchetypeMeasure.product([0.5, vaneLength]), featherLength,
  );
  const pieceKg: M = AutoMovieArchetypeMeasure.ratio(skirtMassKg, 2 * FEATHERS);

  const featherWeight = { type: "measured" as const, kg: pieceKg };
  const quill = leafAndJoin(
    "shaft", "quill",
    { type: "tube", stations: [{ y: 0, outer: rootRadius }, { y: stick, outer: tipRadius }] },
    [0, seatRun, 0], "composite", colors.quill, featherWeight,
  );
  const vane = leafAndJoin(
    "shaft", "vane",
    { type: "box", width: vaneWidth, height: vaneLength, depth: vaneThickness },
    [0, vaneOffset, 0], "composite", colors.vane, featherWeight,
  );
  const feather: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "shaft",
    draw: { family: "shuttlecockFeather", units: {} },
    uses: {
      shaft: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: { frame: IDENTITY, accepts: "both" },
        [quill.port]: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "support" },
        [vane.port]: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "support" },
      })),
      "shaft/quill": quill.use,
      "shaft/vane": vane.use,
    },
    joins: { "shaft/quill": quill.join, "shaft/vane": vane.join },
    ports: { base: AutoMovieArchetypePart.ref("shaft", "base") },
  });

  const flareTurn = AutoMovieArchetypeLocalFrame.turns([0, 0, quillRadius], [
    { axis: "y", degrees: 0 },
    { axis: "x", degrees: flare },
  ]);
  const plume: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "seat",
    draw: { family: "shuttlecockPlume", units: {} },
    uses: {
      seat: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: { frame: IDENTITY, accepts: "both" },
        "mount/feather": { frame: flareTurn, accepts: "support" },
      })),
      feather: AutoMovieArchetypePart.use(feather),
    },
    joins: {
      feather: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("seat", "mount/feather"),
        AutoMovieArchetypePart.ref("feather", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("seat", "base") },
  });
  const skirt: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "anchor",
    draw: { family: "shuttlecockSkirt", units: {} },
    uses: {
      anchor: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: { frame: IDENTITY, accepts: "both" },
      })),
      plume: AutoMovieArchetypePart.use(plume, {
        course: { shape: { type: "circle" }, count: FEATHERS },
      }),
    },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("anchor", "base") },
  });

  const corkDrawing = AutoMovieArchetypeFinish.turned({
    meridian: [
      [0, 0], [0.26, 0, 0.034], [0.5, 0, 0.134], [0.71, 0, 0.294],
      [0.87, 0, 0.5], [0.97, 0, 0.75], [1, 0, 1],
      [1, 0.72], [1.03, 0.73], [1.03, 0.93], [1, 0.94], [1, 0.97], [0.95, 1],
    ],
  });
  const cork: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: corkRadius, round: { radius: corkRadius } },
          { y: corkHeight, outer: corkRadius },
        ],
      },
      material: "cork", color: colors.cork, roughness: 0.8,
      weight: { type: "measured", kg: corkMassKg },
    },
    ports: { origin: { frame: IDENTITY, accepts: "base" } },
    drawing: corkDrawing,
  });
  const gripFrame = AutoMovieArchetypeLocalFrame.quaternion([0, corkRadius, 0], [1, 0, 0, 0]);
  const faceFrame = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [1, 0, 0, 0]);
  const body = AutoMovieArchetypePart.frame({
    base: { frame: IDENTITY, accepts: "both" },
    "solid/cork": { frame: IDENTITY, accepts: "support" },
    "mount/skirt": {
      frame: AutoMovieArchetypeLocalFrame.turns([0, corkHeight, 0], []),
      accepts: "support",
    },
    grip: { frame: gripFrame, accepts: "support" },
    face: { frame: faceFrame, accepts: "support" },
  }, {
    grip: {
      frame: gripFrame,
      surface: { type: "round", radius: corkRadius },
      holds: { turnY: { type: "open" } },
    },
    face: { frame: faceFrame, surface: { type: "point" } },
  });
  return AutoMovieArchetypePart.assemble({
    base: "shuttlecock",
    draw: { family: "shuttlecock", units: {} },
    uses: {
      shuttlecock: AutoMovieArchetypePart.use(body),
      "shuttlecock/cork": AutoMovieArchetypePart.use(cork),
      skirt: AutoMovieArchetypePart.use(skirt),
    },
    joins: {
      cork: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("shuttlecock", "solid/cork"),
        AutoMovieArchetypePart.ref("shuttlecock/cork", "origin"),
      ),
      skirt: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("shuttlecock", "mount/skirt"),
        AutoMovieArchetypePart.ref("skirt", "base"),
      ),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("shuttlecock", "base"),
      grip: AutoMovieArchetypePart.ref("shuttlecock", "grip"),
      face: AutoMovieArchetypePart.ref("shuttlecock", "face"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("shuttlecock", "grip"),
      face: AutoMovieArchetypePart.ref("shuttlecock", "face"),
    },
  });
}
