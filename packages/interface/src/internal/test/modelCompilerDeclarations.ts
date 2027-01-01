import type {
  IAutoMovieCompiledModel,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerParts,
  IAutoMovieCompilerStaging,
  IAutoMovieCompilerStorage,
  IAutoMovieDressing,
  IAutoMovieExportError,
  IAutoMovieExportSource,
  IAutoMovieFrameBody,
  IAutoMovieGarmentDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutput,
  IAutoMovieModelPlaceJoint,
  IAutoMovieModelPlaceSite,
  IAutoMovieModelPoseRequest,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieModelShapeLoft,
  IAutoMovieModelShapePath,
  IAutoMovieModelSiteRequest,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
  IAutoMoviePartAttachment,
  IAutoMoviePartCoat,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartOutput,
  IAutoMoviePartReader,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
  IAutoMoviePreparedModelReader,
  IAutoMovieStagedLoad,
  IAutoMovieStagingRelation,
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

type SizedAssembly = {
  type: "assembly";
  base: "rail";
  uses: { rail: { part: { type: "frame"; ports: {} } } };
  joins: {};
  draw: { family: "rail"; units: { width: "m" }; fixed: { width: 0.2 } };
  bindings: { width: Ratio };
};
type ReceivingSlot = {
  prior: readonly [
    {
      demand: { mount: "foot"; maxSize: { x: Length } };
      names: { ports: { foot: "base" }; sites: { face: "x#contact" } };
    },
    { demand: { ports: { base: { accepts: "both" } }; maxSize: { x: 0.3 } } },
  ];
  demand: { mount: "foot"; maxSize: { x: 0.1 } };
  names: { ports: { foot: "pivot" } };
};

type RegisteredFill = {
  type: "part-model";
  id: "holder";
  root: {
    part: {
      type: "assembly";
      base: "item";
      joins: {};
      draw: { family: "holder"; units: { span: "m" }; fixed: { span: 0.3 } };
      uses: {
        item: {
          part: Source & { type: "reference" };
          slot: {
            prior: ReceivingSlot["prior"];
            demand: {
              sites: { x: { surface: "point" } };
              maxSize: { x: Length; y: { dimension: "__proto__" } };
            };
            names: { sites: { x: "x#contact" } };
          };
        };
      };
    };
  };
};

/** Registered and inline inputs retain literal quantity names and independently mapped sites. */
export type RegisteredSlotInputs = [
  Admits<Parameters<IAutoMovieCompilerModel["prepare"]>, [RegisteredFill, SceneTables]>,
  Admits<IAutoMoviePartAssembly, Omit<SizedAssembly, "draw" | "bindings"> & {
    draw: { family: "fill"; units: { __proto__: "m" }; fixed: { __proto__: 0.1 } };
    bindings: { __proto__: Ratio };
  }>,
  Rejects<{ __proto__: "span" } extends IAutoMoviePartAssembly["bindings"] ? true : false>,
  Rejects<{ sites: { x: { joint: "x" } } } extends IAutoMoviePartSlot.INames ? true : false>,
];

/** Assembly inputs, a replacement draw and each prior role map remain independently expressible. */
export type AssemblyDrawAndSlots = [
  Admits<IAutoMoviePartAssembly, SizedAssembly>,
  Admits<IAutoMoviePartAssembly["bindings"], { width: Length }>,
  Admits<IAutoMoviePartModel, {
    type: "part-model"; id: "rail"; root: { part: SizedAssembly; slot: ReceivingSlot };
  }>,
  Admits<IAutoMoviePartUse, {
    part: Source & { type: "reference" };
    draw: { family: "replacement"; units: { travel: "degrees" } };
    bindings: { travel: { dimension: "angle" } };
    copies: readonly [{ key: "A/B"; values: { travel: 45 } }, { key: "A"; seed: 31 }];
    slot: ReceivingSlot;
  }>,
  Admits<IAutoMoviePartSlot["prior"], readonly []>,
  Admits<IAutoMoviePartSlot["prior"], ReceivingSlot["prior"]>,
  Admits<IAutoMoviePartSlot, { prior: ReceivingSlot["prior"] }>,
  Rejects<"prior" extends keyof IAutoMoviePartSlot.IConstraint ? true : false>,
  Rejects<{ width: boolean } extends IAutoMoviePartAssembly["bindings"] ? true : false>,
  Rejects<{ family: "bad"; units: { width: "cm" } } extends IAutoMoviePartAssembly["draw"] ? true : false>,
  Rejects<readonly [{ names: { ports: { foot: "base" } } }] extends IAutoMoviePartSlot["prior"] ? true : false>,
  Rejects<{ demand: {}; names: { ports: { foot: 1 } } } extends IAutoMoviePartSlot.IConstraint ? true : false>,
  Rejects<{ maxSize: { x: "span" } } extends IAutoMoviePartSlot.IDemand ? true : false>,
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

type PoseTables = { tables: readonly ["pose"]; sites: readonly [] };
type SceneTables = PoseTables & { poseAffordances: "scene" };
type Place = IAutoMovieModelReader.ISampleOf<IAutoMovieModelPoseRequest>["affordances"][number];
type FailedValue<Result> = Result extends { success: false; value: infer Value } ? Value : never;
type MixedBatch = IAutoMovieModelReader.IBatch<readonly [IAutoMovieModelPoseRequest, IAutoMovieModelSiteRequest]>;
type PartialPose = NonNullable<FailedValue<MixedBatch[0]>>;

/** Failed preparations can retain readers. A failed pose can retain only its own projection. */
export type PartialSceneReads = [
  Admits<FailedValue<ReturnType<IAutoMovieCompilerModel["prepare"]>>, ModelReader | null>,
  Admits<FailedValue<ReturnType<IAutoMovieCompilerParts["prepare"]>>, PartReader | null>,
  Admits<FailedValue<MixedBatch[0]>, IAutoMovieModelReader.ISampleOf<IAutoMovieModelPoseRequest> | null>,
  Admits<FailedValue<MixedBatch[1]>, IAutoMovieModelReader.ISampleOf<IAutoMovieModelSiteRequest> | null>,
  Admits<PartialPose["affordances"], readonly [
    IAutoMovieModelPlaceJoint<"x#contact">,
    IAutoMovieModelPlaceSite<"x"> & { rides: "x#contact" },
  ]>,
  Rejects<PartialPose extends FailedValue<MixedBatch[1]> ? true : false>,
  Rejects<IAutoMovieModelReader.ISampleOf<IAutoMovieModelSiteRequest> extends PartialPose ? true : false>,
];

/** Scene projection is optional through both preparation routes and preserves joint and site data. */
export type PoseAffordanceSelection = [
  Admits<Parameters<IAutoMovieCompilerModel["prepare"]>[1], PoseTables>,
  Admits<Parameters<IAutoMovieCompilerModel["prepare"]>[1], SceneTables>,
  Admits<Parameters<IAutoMovieCompilerParts["prepare"]>[1], Parts & { model: SceneTables }>,
  Admits<IAutoMovieModelReader.IPreparation["poseAffordances"], "scene">,
  Rejects<PoseTables & { poseAffordances: "position" } extends
    Parameters<IAutoMovieCompilerModel["prepare"]>[1] ? true : false>,
  Rejects<Parts & { model: PoseTables & { poseAffordances: "position" } } extends
    Parameters<IAutoMovieCompilerParts["prepare"]>[1] ? true : false>,
  Admits<Place, IAutoMovieModelPlaceJoint>,
  Admits<Place, IAutoMovieModelPlaceSite>,
  Rejects<"position" extends IAutoMovieModelReader.IPreparation["poseAffordances"] ? true : false>,
  Rejects<"poseAffordances" extends keyof IAutoMovieModelPoseRequest ? true : false>,
];

type LinkFrame = { type: "body"; body: "rack"; frame: "x" };
type LawnFrame = { type: "body"; body: "yard"; frame: "yard/lawn" };
type DensitySource = NonNullable<IAutoMoviePartUse["densityFrom"]>;

/** Density belongs to an occurrence and names a nonempty sequence of literal labels. */
export type MeasuredDensityPath = [
  Admits<IAutoMoviePartUse, { part: IAutoMoviePartLeaf; densityFrom: readonly ["plant", "trunk"] }>,
  Admits<IAutoMoviePartUse, { part: Source & { type: "reference" }; densityFrom: readonly ["stock[a/b]", "stem1"] }>,
  Admits<DensitySource, readonly ["__proto__"]>,
  Rejects<readonly [] extends DensitySource ? true : false>,
  Rejects<"plant/trunk" extends DensitySource ? true : false>,
  Rejects<readonly ["plant", 0] extends DensitySource ? true : false>,
  Rejects<"densityFrom" extends keyof IAutoMoviePartLeaf.IAllocatedWeight ? true : false>,
];
type Pair = { support: { body: "rack"; port: "out" }; base: { body: "tool"; port: "base" } };
type Interval<From extends string, To extends string> = {
  during: { type: "interval"; from: { type: "instant"; id: From }; to: { type: "instant"; id: To } };
};

/** Literal frame names, explicit surface selection and repeated attachments use separate fields. */
export type PublicFramesAndIntervals = [
  Admits<IAutoMovieFrameBody, LinkFrame>,
  Admits<IAutoMovieFrameBody, { type: "body"; body: "rack"; frame: "x#contact" }>,
  Admits<IAutoMovieFrameBody, LinkFrame & { surface: "patch" }>,
  Admits<IAutoMovieFrameBody, LawnFrame & { surface: "ground" }>,
  Admits<IAutoMovieFrameBody, LawnFrame & { surface: "ground"; at: { along: 0; across: 0.2; unit: "metre" } }>,
  Admits<IAutoMovieFrameBody, { type: "body"; body: "yard"; frame: "yard/lawn#patch" }>,
  Rejects<LawnFrame & { surface: "ground"; at: { across: 0.2 } } extends IAutoMovieFrameBody ? true : false>,
  Rejects<LawnFrame & { surface: "#patch" } extends IAutoMovieFrameBody ? true : false>,
  Admits<IAutoMovieFrameBody, LawnFrame & { surface: "patch"; at: { along: -1; across: 1; unit: "share" } }>,
  Admits<IAutoMovieFrameBody, LawnFrame & { surface: "patch"; at: { along: 0.2; unit: "metre" } }>,
  Admits<IAutoMovieFrameBody, LawnFrame & { surface: "patch"; at: { along: 0.2 } }>,
  Rejects<LawnFrame & { at: { along: 1; unit: "percent" } } extends IAutoMovieFrameBody ? true : false>,
  Rejects<"contact" extends IAutoMovieFrameBody["surface"] ? true : false>,
  Admits<Parameters<IAutoMovieCompilerParts["scene"]>[0]["attachments"], readonly [
    Pair & Interval<"first/begin", "first/end">,
    Pair & Interval<"second/begin", "second/end">,
  ]>,
  Rejects<Pair extends IAutoMoviePartAttachment ? true : false>,
  Admits<IAutoMovieStagingRelation["begin"], { over: 0 }>,
  Rejects<"begin" extends keyof IAutoMoviePartAttachment ? true : false>,
  Rejects<"attachmentPair" extends keyof IAutoMovieStagingRelation ? true : false>,
  Rejects<"attachmentPairs" extends keyof Parameters<IAutoMovieCompilerParts["scene"]>[0] ? true : false>,
  Rejects<Interval<"a", "b"> & Omit<Pair, "base"> extends IAutoMoviePartAttachment ? true : false>,
];

type Write = Parameters<IAutoMovieCompilerStorage["store"]>[0];
type LegacyWrite = { readonly address: string; readonly expected: string | null; readonly bytes: Uint8Array };
type LoadReader = NonNullable<ReturnType<IAutoMovieCompilerStaging["prepareLoads"]>["value"]>;
type Sample = NonNullable<IAutoMovieExportSource.IClip["sample"]>;

/** Existing storage adapters remain valid. A publication decision must be synchronous. */
export type ConditionalPublication = [
  Admits<IAutoMovieCompilerStorage, {
    read(address: string): Promise<IAutoMovieCompilerStorage.IStored | null>;
    store(request: LegacyWrite): Promise<boolean>;
  }>,
  Admits<Write, LegacyWrite>,
  Admits<Write, LegacyWrite & { current: () => false }>,
  Admits<Write, LegacyWrite & { expected: null; current: () => true }>,
  Rejects<LegacyWrite & { current: (signal: AbortSignal) => boolean } extends Write ? true : false>,
  Rejects<LegacyWrite & { current: () => boolean | Promise<boolean> } extends Write ? true : false>,
  Rejects<Promise<void> extends ReturnType<IAutoMovieCompilerStorage["store"]> ? true : false>,
  Admits<Write["current"], () => boolean>,
  Admits<() => boolean, NonNullable<Write["current"]>>,
  Rejects<(() => Promise<boolean>) extends Write["current"] ? true : false>,
  Rejects<(() => void) extends Write["current"] ? true : false>,
];

/** Sided snapshot reads admit inactive entries. Export samples can return a located error. */
export type SnapshotAndExportReads = [
  Admits<FailedValue<ReturnType<IAutoMovieCompilerStaging["prepareLoads"]>>, LoadReader | null>,
  Admits<Parameters<LoadReader["read"]>, [{ second: 0; side: "right" }]>,
  Admits<Parameters<LoadReader["read"]>[0], { second: 1; side: "left" | "right" }>,
  Rejects<{ second: 1 } extends Parameters<LoadReader["read"]>[0] ? true : false>,
  Admits<ReturnType<LoadReader["read"]>, readonly [null, IAutoMovieStagedLoad]>,
  Admits<readonly (IAutoMovieStagedLoad | null)[], ReturnType<LoadReader["read"]>>,
  Admits<ReturnType<LoadReader["read"]>, NonNullable<ReturnType<IAutoMovieCompilerStaging["loads"]>["value"]>>,
  Admits<Parameters<Sample>, [number, "before" | "at" | "after"]>,
  Admits<ReturnType<Sample>, readonly [Float32Array, Float64Array]>,
  Admits<ReturnType<Sample>, IAutoMovieExportError>,
  Rejects<Omit<IAutoMovieExportError, "path"> extends ReturnType<Sample> ? true : false>,
  Rejects<readonly [Float32Array, IAutoMovieExportError] extends ReturnType<Sample> ? true : false>,
  Rejects<"left" extends Parameters<Sample>[1] ? true : false>,
  Rejects<Promise<IAutoMovieExportError> extends ReturnType<Sample> ? true : false>,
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
