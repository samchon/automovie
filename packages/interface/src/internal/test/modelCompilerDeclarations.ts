import type {
  IAutoMovieCompiledModel,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerParts,
  IAutoMovieDressing,
  IAutoMovieGarmentDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutput,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieModelShapeLoft,
  IAutoMovieModelShapePath,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
  IAutoMoviePartAttachment,
  IAutoMoviePartCoat,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartOutput,
  IAutoMoviePartReader,
  IAutoMoviePartUse,
  IAutoMoviePreparedModelReader,
} from "../..";

type Admits<Contract, Declaration extends Contract> = Declaration;
type Rejects<Assignable extends false> = Assignable;
type Length = { dimension: "span" };
type Ratio = { operator: "/"; left: Length; right: 2 };
type Frame = { type: "turns"; xyz: readonly [0, Length, 0]; turns: readonly [] };
type Source = { target: "part-model"; id: "support" };
type Mount = {
  wearer: Source & { type: "reference" };
  target: "site";
  id: "top";
  frame: Frame;
  clear: { parts: readonly ["base/skin"]; toward: readonly [0, 1, 0]; gap: Length };
};

/** Occurrence inputs stay separate from resolved values and timed stage attachments. */
export type DrawAndMount = [
  Admits<IAutoMoviePartAssembly, {
    type: "assembly";
    draw: { family: "panel"; units: { span: "m"; speed: "m/s"; duration: "s" } };
    base: "sheet";
    uses: { sheet: { part: { type: "frame"; ports: {} } } };
    joins: {};
    ground: { stands: readonly ["sheet"]; origin: { part: "sheet"; offset: { x: Length } } };
    unknowns: readonly [{ id: "rise"; min: 0; max: Length }];
    equations: readonly [{
      type: "on";
      of: { part: null; moves: readonly [{ by: "rise"; slide: { x: 0; y: 1; z: 0 } }] };
      plane: { part: null };
      height: Length;
    }];
    fits: readonly [{ parts: readonly ["frame/rail", "panel"]; depth: Length }];
    relations: readonly [{
      type: "apart";
      things: readonly ["frame/rail"];
      from: readonly [{ site: "top" }];
      poses: readonly [readonly [{ joint: "frame/turn"; at: readonly [30] }]];
      distance: Length;
    }];
  }>,
  Admits<IAutoMoviePartUse["coats"], {
    panel: "#112233";
    "base[a]/trim": { roughness: 0.5; color: "#334455" };
  }>,
  Admits<IAutoMoviePartLeaf["attach"], Mount>,
  Admits<IAutoMoviePartUse["attach"], Mount>,
  Admits<IAutoMoviePartAssembly["attach"], Mount>,
  Admits<IAutoMoviePartLeaf["correction"], {
    type: "bound-mass"; minimum: { dimension: "mass" }; source: "lower bound";
  }>,
  Admits<IAutoMoviePartUse["frictions"], {
    ".": readonly [{ against: "tile"; static: Ratio; kinetic: 0.1; source: "measurement" }];
  }>,
  Admits<IAutoMoviePartAssembly["stems"], {
    strand: { length: Length; radius: Length; tip: Length; stiffness: 5; density: 2; leaves: 1; damping: Ratio };
  }>,
  Rejects<"weight" extends keyof IAutoMoviePartCoat ? true : false>,
  Rejects<IAutoMoviePartAttachment extends IAutoMoviePartUse["attach"] ? true : false>,
  Rejects<Length extends IAutoMovieModelProducts["dimensions"][string] ? true : false>,
  Rejects<Length extends IAutoMovieModelProducts["fits"][number]["depth"] ? true : false>,
  Rejects<"unmeasured" extends IAutoMovieModelProducts["provenance"]["units"][string] ? true : false>,
];

type ModelReader = NonNullable<ReturnType<IAutoMovieCompilerModel["prepare"]>["value"]>;
type PartReader = NonNullable<ReturnType<IAutoMovieCompilerParts["prepare"]>["value"]>;
type Parts = { ports: readonly ["top"]; controls: readonly ["turn"] };
type Tables = { tables: readonly ["site"]; sites: readonly ["top"] };

/** Preparation through either service preserves both projections, including on partial failure. */
export type PreparedReads = [
  Admits<Parameters<IAutoMovieCompilerModel["prepare"]>[1], Tables & { parts: Parts }>,
  Admits<Parameters<IAutoMovieCompilerParts["prepare"]>[1], Parts & { model: Tables }>,
  Admits<IAutoMoviePreparedModelReader, ModelReader>,
  Admits<IAutoMoviePreparedModelReader, PartReader>,
  Admits<IAutoMovieModelReader, PartReader>,
  Admits<IAutoMoviePartReader, ModelReader>,
  Rejects<IAutoMoviePartReader extends ModelReader ? true : false>,
  Rejects<IAutoMovieModelReader extends PartReader ? true : false>,
  Admits<IAutoMovieCompilerModel.IProduct, readonly [Source, { type: "relations" }]>,
  Admits<IAutoMovieCompilerModel.IProduct, readonly [Source, { type: "fits" }]>,
];

type Leaf = IAutoMoviePartLeaf["element"]["shape"];
type Port = IAutoMoviePartLeaf["ports"][string];
type Site = NonNullable<IAutoMoviePartLeaf["sites"]>[string];
type Station = { type: "along"; fraction: Ratio; axis: "binormal" };
type Stream = { type: "stream"; part: "outlet"; speed: { dimension: "speed" }; falls: Length };
type Section = { y: Length; radius: { x: Length; z: Length }; middle: readonly [Length, 0] };
type End = { from: "outer"; to: "inner" };

/** Numeric slots bind on declarations and stay numeric in resolved shape and scene data. */
export type StationsAndMedia = [
  Admits<Port, {
    frame: Frame;
    accepts: "base";
    project: Station;
    edgeRun: { from: readonly [0, 0, 0]; to: readonly [Length, 0, 0] };
  }>,
  Admits<Site["project"], Station>,
  Admits<Extract<Leaf, { type: "path" }>["bendRadius"], Length>,
  Admits<Extract<Leaf, { type: "path" }>["surfaceEnds"], End>,
  Admits<Extract<Leaf, { type: "strut" }>["surfaceEnds"], End>,
  Admits<Extract<Leaf, { type: "blade" }>["fuller"], { width: Ratio; depth: Length }>,
  Admits<Extract<Leaf, { type: "loft" }>["outer"][number], Section>,
  Admits<Extract<Leaf, { type: "loft" }>["floorThickness"], Length>,
  Admits<IAutoMoviePartOutput["to"], Stream>,
  Admits<IAutoMovieModelYieldSheet["held"], readonly []>,
  Rejects<Stream extends IAutoMovieModelOutput["to"] ? true : false>,
  Rejects<Section extends IAutoMovieModelShapeLoft.Section ? true : false>,
  Rejects<Length extends IAutoMovieModelShapePath["bendRadius"] ? true : false>,
  Rejects<{ type: "along"; fraction: 1; axis: "world" } extends Port["project"] ? true : false>,
  Rejects<{ from: readonly [0, 0]; to: readonly [1, 1] } extends Port["edgeRun"] ? true : false>,
];

type Sheet = Extract<IAutoMovieCompiledModel["yields"][string], { type: "sheet" }>;
type SheetInput = Extract<IAutoMoviePartLeaf["yields"], { type: "sheet" }>;
type Loose = { type: "sheet"; fabric: { bending: 1 }; along: "x"; source: "test"; held: readonly [] };
type Inextensible = { traction: 1; compliance: 0; nodalError: 0 };
type MotionBounds = {
  traction: { operator: "/"; left: { dimension: "force" }; right: Length };
  compliance: { operator: "/"; left: Length; right: { dimension: "force" } };
  tangentVariation: { operator: "/"; left: 1; right: Length };
  nodalError: Length;
};

/** A sheet can use estimates or complete motion bounds. Only inputs accept expressions. */
export type SheetAccuracy = [
  Admits<IAutoMovieModelElement["yields"], Loose>,
  Admits<IAutoMovieModelYieldSheet.ISurfaceAccuracy, Inextensible>,
  Admits<Sheet, Loose & { accuracy: Inextensible }>,
  Admits<Sheet["accuracy"], { traction: 0; compliance: 1; tangentVariation: 0; nodalError: 0 }>,
  Admits<SheetInput["accuracy"], MotionBounds>,
  Rejects<MotionBounds extends Sheet["accuracy"] ? true : false>,
  Rejects<Omit<Inextensible, "traction"> extends SheetInput["accuracy"] ? true : false>,
  Rejects<Omit<Inextensible, "compliance"> extends SheetInput["accuracy"] ? true : false>,
  Rejects<Omit<Inextensible, "nodalError"> extends Sheet["accuracy"] ? true : false>,
];

type Point = { x: Length; y: 0; z: 0 };
type Formula = IAutoMovieGarmentDeclaration.Formula;
type Angle = { type: "wearerAngle"; from: "base"; to: "end"; run: "x"; rise: "y" };
type Distance = { type: "wearerDistance"; from: "base"; to: "end" };
type Coordinate = { type: "wearerJoint"; joint: "base"; axis: "x" };

/** The carrier projection, named section and draft all use the same model selection. */
export type CarrierDeclarations = [
  Admits<IAutoMovieDressing["wearer"], Source & { type: "reference" }>,
  Admits<IAutoMovieDressing["wearer"], IAutoMoviePartModel>,
  Admits<IAutoMoviePartAssembly["wearerRings"], {
    band: { points: readonly [Point, Point, Point]; line: readonly [Point, Point]; front: Point; faces: readonly [0, 2] };
  }>,
  Admits<IAutoMovieCompilerModel.IProduct, readonly [Source, { type: "wearer"; draw: true; stance: readonly [] }]>,
  Admits<IAutoMovieCompilerModel.IProduct, readonly [Source, { type: "wearerSkin"; deviation: 0 }]>,
  Admits<IAutoMovieCompilerModel.IProduct, readonly [Source, { type: "section"; name: "band" }]>,
  Admits<Formula, {
    type: "difference";
    left: { type: "product"; values: readonly [Distance, { type: "sin"; degrees: Angle }] };
    right: Coordinate;
  }>,
  Admits<Formula, { type: "sqrt"; of: { type: "power"; left: Distance; right: 2 } }>,
  Rejects<readonly [Source, { type: "section" }] extends IAutoMovieCompilerModel.IProduct ? true : false>,
  Rejects<{ type: "reference"; target: "garment"; id: "cloth" } extends IAutoMovieDressing["wearer"] ? true : false>,
  Rejects<{ type: "wearerJoint"; joint: "a"; axis: "w" } extends Formula ? true : false>,
  Rejects<{ type: "wearerDistance"; from: "a" } extends Formula ? true : false>,
  Rejects<{ type: "wearerAngle"; from: "a"; to: "b" } extends Formula ? true : false>,
  Rejects<{ type: "cos"; of: Angle } extends Formula ? true : false>,
];
