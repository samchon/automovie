import type {
  IAutoMovieCompilerModel,
  IAutoMovieCountedGroup,
  IAutoMovieGarmentDeclaration,
  IAutoMovieModelDeclaration,
  IAutoMovieModelFit,
  IAutoMovieModelProducts,
  IAutoMovieModelPublication,
  IAutoMovieModelRepeat,
  IAutoMovieModelRig,
  IAutoMoviePartAssembly,
  IAutoMoviePartBand,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
  IAutoMovieRigSymmetry,
} from "../..";

// The no-emit program checks the authoring and product boundaries through
// the public entry point. The package itself ships no executable fixtures.
type Admits<Contract, Declaration extends Contract> = Declaration;
type Rejects<Assignable extends false> = Assignable;
type Count = { readonly dimension: "count" };
type Length = { readonly dimension: "length" };
type Positive = { readonly operator: ">"; readonly left: Count; readonly right: 0 };
type Model = IAutoMovieModelDeclaration<string, "length" | "count">;

/** An unresolved carrier name remains available for each part that requested it. */
export type JointReferences = [
  Admits<IAutoMovieModelDeclaration<"pivot">["jointReferences"], readonly [
    { part: "left"; joint: "rail" },
    { part: "right"; joint: "rail" },
  ]>,
  Rejects<readonly [{ joint: "pivot" }] extends Model["jointReferences"] ? true : false>,
  Rejects<readonly [{ part: "panel"; joint: number }] extends Model["jointReferences"] ? true : false>,
];

type Frame = { xyz: readonly [0, Length, 0]; xyzw: readonly [0, 0, 0, 1] };
type Ray = { type: "enter"; toward: readonly [Length, 0, 0]; normal: true };
type Port = IAutoMoviePartLeaf["ports"][string];
type Site = NonNullable<IAutoMoviePartLeaf["sites"]>[string];

/** A mounted child and a contact can project from the same dimensional frame. */
export type ProjectedFrames = [
  Admits<Port, { frame: Frame; accepts: "both"; project: Ray }>,
  Admits<NonNullable<Site["project"]>, Ray>,
  Admits<NonNullable<Port["project"]>, { type: "arc"; arc: Count; angle: 90 }>,
  Admits<NonNullable<Site["bears"]>, {
    rupture: { dimension: "stress" };
    root: readonly [0, Length, 0];
  }>,
  Rejects<{ type: "exit"; toward: readonly [0, 1] } extends Port["project"] ? true : false>,
  Rejects<{ rupture: 100; root: { part: null } } extends Site["bears"] ? true : false>,
];

/** Sizing passes a guard alongside the child draw without changing its operand scope. */
export type ConditionalSizing = [
  Admits<Pick<IAutoMoviePartUse, "draw" | "bindings" | "enabled">, {
    draw: { family: "span"; units: { width: "m" } };
    bindings: { width: Length };
    enabled: Positive;
  }>,
  Admits<NonNullable<IAutoMoviePartAssembly["ports"]>[string], {
    use: "rail"; name: "tip"; each: "copy"; enabled: Positive;
  }>,
  Admits<IAutoMoviePartAssembly.IRef["enabled"], Positive>,
  Admits<IAutoMoviePartAssembly.ICourseRef["enabled"], Positive>,
  Admits<IAutoMoviePartAssembly.IChannelControl["enabled"], Positive>,
  Admits<IAutoMoviePartAssembly.IJointControl["enabled"], Positive>,
  Admits<Model["parts"][number]["enabled"], Positive>,
  Rejects<{ dimension: "outside" } extends Model["parts"][number]["enabled"] ? true : false>,
  Rejects<boolean extends IAutoMoviePartUse["enabled"] ? true : false>,
];

type AssemblyRig = NonNullable<IAutoMoviePartAssembly["rig"]>;
type VariantRig = NonNullable<IAutoMoviePartAssembly.IVariant["rig"]>;
type Symmetry = NonNullable<AssemblyRig["symmetries"]>[number];
type VariantSymmetry = NonNullable<VariantRig["symmetries"]>[number];

/** Only assembly declarations can condition a symmetry on the chosen dimensions. */
export type ConditionalSymmetries = [
  Admits<Symmetry["enabled"], Positive>,
  Admits<VariantSymmetry["enabled"], Positive>,
  Admits<Symmetry["values"][number]["offset"], Length>,
  Rejects<boolean extends Symmetry["enabled"] ? true : false>,
  Rejects<"enabled" extends keyof IAutoMovieRigSymmetry ? true : false>,
  Rejects<"enabled" extends keyof NonNullable<IAutoMovieModelRig["symmetries"]>[number] ? true : false>,
];

/** An override can change an individual surface property without changing the solid. */
export type PartCoats = [
  Admits<Model["coats"], {
    post: "#405060";
    panel: { opacity: 0.4; roughness: 0.2 };
  }>,
  Rejects<"shape" extends keyof IAutoMovieModelDeclaration.ICoat ? true : false>,
  Rejects<{ post: { color: number } } extends Model["coats"] ? true : false>,
];

type ModelSymmetry = NonNullable<NonNullable<Model["rig"]>["symmetries"]>[number];
type ModelValue = ModelSymmetry["values"][number];

/** A single coordinate map may depend on the draw. The published value has no gate. */
export type ConditionalSymmetryValues = [
  Admits<ModelValue["enabled"], Positive>,
  Admits<Symmetry["values"][number]["enabled"], Positive>,
  Rejects<{ dimension: "outside" } extends ModelValue["enabled"] ? true : false>,
  Rejects<"enabled" extends keyof IAutoMovieRigSymmetry.IValue ? true : false>,
];

type Group = NonNullable<Model["groups"]>[number];
type Member = NonNullable<NonNullable<Group["each"]>["parts"]>[number];
type Row = { index: "row"; count: { name: "rows"; value: 4; least: 1; reason: "Fill the span." } };
type RowIndex = { dimension: "{row}" };
type BeforeReverse = { operator: ">"; left: { dimension: "{row.reverse}" }; right: RowIndex };
type Constraint = NonNullable<Model["draw"]["constraints"]>[number];

/** Dependent rows reuse the declared count and keep their coefficients constant. */
export type CountedConstraints = [
  Admits<IAutoMovieCountedGroup.ICount["budget"], { total: 8; peer: Row["count"] }>,
  Rejects<{ total: 8; peer: { value: 4 } } extends IAutoMovieCountedGroup.ICount["budget"] ? true : false>,
  Admits<Constraint, {
    requires: readonly [Row["count"]];
    terms: { length: 4 };
    maximum: 1;
    reason: "The rows fit the span.";
  }>,
  Rejects<readonly [number] extends Constraint["requires"] ? true : false>,
  Rejects<{ length: RowIndex } extends Constraint["terms"] ? true : false>,
];

/** A section chooses one body per column and retains the outer group's numbering. */
export type CountedSections = [
  Admits<IAutoMovieCountedGroup.Index<"i">, "{i.section}" | "{i.row}" | "{i.column}">,
  Admits<Group, {
    index: "i";
    count: { name: "bars"; value: 5; least: 1; reason: "Fill in order." };
    sections: readonly [{
      count: Row["count"];
      each: readonly [
        { carries: { "rail{i.row}": readonly ["bar{i.number}"] } },
        { symmetries: { mirror: { values: readonly [{
          coordinate: { of: "joint{i.number}" };
          factor: -1;
          offset: 0;
          enabled: { dimension: "{i.column}" };
        }] } } },
      ];
    }];
  }>,
  Rejects<readonly [{ count: number; each: readonly [{ parts: readonly [] }] }] extends Group["sections"] ? true : false>,
];

type ModelColumn = NonNullable<Group["sections"]>[number]["each"][number];
type AssemblyColumn = NonNullable<IAutoMoviePartAssembly.IGroup["sections"]>[number]["each"][number];
type ColumnGate = { operator: ">"; left: { dimension: "{row.column}" }; right: 0 };
type ReverseIndex = { dimension: "{row.reverse}" };

/** A section can select a nested group by its column, independently of the draw. */
export type SectionGroups = [
  Admits<NonNullable<ModelColumn["groups"]>[number]["enabled"], ColumnGate>,
  Admits<NonNullable<AssemblyColumn["groups"]>[number]["enabled"], ColumnGate>,
  Rejects<Positive extends NonNullable<ModelColumn["groups"]>[number]["enabled"] ? true : false>,
  Rejects<Positive extends NonNullable<AssemblyColumn["groups"]>[number]["enabled"] ? true : false>,
  Admits<IAutoMoviePartAssembly.IGroup, Row & {
    sections: readonly [{
      count: Row["count"];
      each: readonly [{
        copies: { peg: readonly [{ key: "peg{row.section}/{row.row}/{row.column}" }] };
      }];
    }];
    firstHalf: {
      childPorts: { head: { "port{row.reverse}": {
        frame: { xyz: readonly [ReverseIndex, 0, 0]; xyzw: Frame["xyzw"] };
        accepts: "both";
      } } };
    };
  }>,
  Rejects<{ copies: { peg: readonly [{ key: ReverseIndex }] } } extends AssemblyColumn ? true : false>,
  Rejects<"drawingBodies" extends keyof AssemblyColumn ? true : false>,
  Rejects<"childPorts" extends keyof ModelColumn ? true : false>,
];

/** Selected members append their ids to the original relations by position. */
export type GroupRelations = [
  Admits<ModelColumn["relationThings"], { 0: readonly ["key{row}"]; 1: readonly ["key{row}"] }>,
  Admits<ModelColumn["relationFrom"], { 0: readonly ["key{row}"] }>,
  Rejects<{ 0: string } extends ModelColumn["relationThings"] ? true : false>,
  Rejects<{ 0: readonly [RowIndex] } extends ModelColumn["relationFrom"] ? true : false>,
];

type GroupDrawings = NonNullable<ModelColumn["drawingBodies"]>;
type Block = { type: "bevel"; width: Length; height: 1; depth: 1; inset: 0.1 };
type Heading = { operator: "*"; left: 30; right: ReverseIndex };

/** Paired bodies share an indexed turn and use dimensions from the enclosing model. */
export type GroupDrawingBodies = [
  Admits<GroupDrawings, { hub: readonly [
    { form: Block; turn: { y: Heading }; reach: { z: Length } },
    { form: Block; turn: { y: Heading }; reach: { x: Length; z: Length } },
  ] }>,
  Rejects<{ hub: readonly [{ form: Block; turn: { y: { dimension: "outside" } } }] } extends
    GroupDrawings ? true : false>,
  Rejects<{ hub: { form: Block } } extends GroupDrawings ? true : false>,
];

/** Only a group can bind its scoped ordinals next to the family's literal dimensions. */
export type CountedMembers = [
  Admits<Group, Row & {
    when: { axis: "style"; option: "slatted" };
    atFirst: { physics: { material: "wood" }; rig: { root: "bar{row}" } };
    first: 1;
    each: {
      parts: readonly [{
        id: "bar{row}";
        shape: { type: "box"; width: Length; height: 1; depth: 1 };
        enabled: RowIndex;
      }];
      fitParts: { 0: readonly ["bar{row}"] };
      bendCarries: { railBend: readonly ["bar{row}"] };
      lines: readonly [{
        id: "cord{row}";
        from: { part: "bar{row}" };
        to: { part: "rail"; turn: { y: RowIndex } };
        radius: Length;
      }];
      outlines: { plate: readonly [{ x: Length; y: RowIndex }] };
      drawingBodies: { rail: readonly [{
        form: { type: "bevel"; width: Length; height: 1; depth: 1; inset: 0.1 };
        turn: { y: RowIndex };
        reach: { z: Length };
      }] };
      sweepOutlines: { plate: readonly [{ x: RowIndex; y: Length }] };
      groups: readonly [{
        index: "column";
        count: Row["count"];
        enabled: BeforeReverse;
        afterFirst: { carries: { "joint{row}": readonly ["bar{column.previous}"] } };
      }];
    };
    atLast: {
      held: { sheet: readonly ["anchor{row.last}"] };
      sheetCarries: { sheet: readonly ["bar{row.last}"] };
    };
    firstHalf: { places: { bar: readonly [{ part: null; turn: { y: RowIndex } }] } };
  }>,
  Admits<Member["enabled"], { dimension: "{row.count}" }>,
  Admits<IAutoMovieCountedGroup.Index<"row">, "{row.previous}" | "{row.middle}" | "{row.half}">,
  Admits<IAutoMovieCountedGroup.Index<"row">, "{row.reverse}">,
  Rejects<"{column.reverse}" extends IAutoMovieCountedGroup.Index<"row"> ? true : false>,
  Rejects<{ rail: readonly [{ turn: { y: RowIndex } }] } extends
    NonNullable<Group["each"]>["drawingBodies"] ? true : false>,
  Rejects<Positive extends Group["enabled"] ? true : false>,
  Rejects<"{column}" extends IAutoMovieCountedGroup.Index<"row"> ? true : false>,
  Rejects<RowIndex extends Model["parts"][number]["enabled"] ? true : false>,
  Rejects<{ dimension: "outside" } extends Member["enabled"] ? true : false>,
  Rejects<{ railBend: string } extends NonNullable<Group["each"]>["bendCarries"] ? true : false>,
  Rejects<{ dimension: "outside" } extends
    NonNullable<NonNullable<Group["each"]>["lines"]>[number]["radius"] ? true : false>,
  Rejects<{ index: "row"; count: number } extends Group ? true : false>,
];

/** Child copies, port frames and symmetry pairs share an occurrence's index. */
export type CountedChildren = [
  Admits<IAutoMoviePartAssembly["forwardGroups"], readonly ["frame"]>,
  Rejects<"forwardGroups" extends keyof IAutoMoviePartAssembly.IGroupBody ? true : false>,
  Admits<NonNullable<IAutoMoviePartAssembly["groups"]>[number], Row & {
    enabled: { operator: ">"; left: 30; right: 15 };
    atFirst: {
      childDrawings: { block: { type: "bevel"; width: Length; height: 1; depth: 1; inset: 0.1 } };
      totalKg: { dimension: "mass" };
      covers: { shell: { parts: readonly []; meridians: Count } };
      webs: { cloth: { lines: readonly []; closed: true } };
    };
    atSecond: {
      bends: readonly [{
        form: "free";
        part: "rail";
        bend: { id: "flex"; about: { x: 0; y: 0; z: 1 }; turn: 30; longest: Length; halvings: 1 };
      }];
    };
    each: {
      copies: { bars: readonly [{ key: "bar{row}" }] };
      coverParts: { shell: readonly ["sector{row}"] };
      groups: readonly [{
        index: "column";
        count: Row["count"];
        enabled: BeforeReverse;
        each: { ports: { "slot{column}": { use: "bar{row.reverse}"; name: "slot{column}" } } };
      }];
      webLines: { cloth: readonly [readonly [
        { at: { use: "frame"; name: "slot{row}" } },
        { at: { use: "bars"; key: "bar{row}"; name: "end" }; offset: readonly [0, Length, 0] },
      ]] };
      lines: {
        "cord{row}": {
          from: { at: { use: "frame"; name: "slot{row}" } };
          to: { at: { use: "bars"; key: "bar{row}"; name: "end" } };
          radius: Length;
        };
      };
      childOutlines: { plate: readonly [{ x: Length; y: RowIndex }] };
      childLoftOutlines: { plate: readonly [{ point: readonly [Length, RowIndex]; corner: true }] };
      childHoles: { plate: readonly [readonly [
        { x: RowIndex; y: 0 },
        { x: Length; y: 0 },
        { x: Length; y: 1 },
      ]] };
      childPorts: { frame: { "slot{row}": { frame: Frame; accepts: "both" } } };
      childFormPorts: { frame: { 1: { "slot{row}": readonly [0, RowIndex, 0] } } };
    };
    whenReflected: {
      symmetries: { mirror: { parts: readonly [{ from: "bar{row}"; to: "bar{row.reflected}" }] } };
    };
    firstHalf: {
      symmetries: { reverse: { parts: readonly [{ from: "bar{row}"; to: "bar{row.reverse}" }] } };
    };
  }>,
  Rejects<{ plate: readonly [{ x: 0; y: 1 }] } extends
    IAutoMoviePartAssembly.IGroupBody["childLoftOutlines"] ? true : false>,
  Rejects<Positive extends IAutoMoviePartAssembly.IGroup["enabled"] ? true : false>,
  Rejects<boolean extends IAutoMoviePartAssembly.IGroupBody["totalKg"] ? true : false>,
  Rejects<{ shell: string } extends IAutoMoviePartAssembly.IGroupBody["coverParts"] ? true : false>,
  Rejects<{ cloth: readonly [readonly [{ at: { use: "frame" } }]] } extends
    IAutoMoviePartAssembly.IGroupBody["webLines"] ? true : false>,
  Rejects<"parts" extends keyof IAutoMoviePartAssembly.IGroupBody ? true : false>,
  Rejects<"uses" extends keyof IAutoMovieModelDeclaration.IGroupBody ? true : false>,
];

/** Chart additions retain the garment's coordinate and run contracts. */
export type CountedCharts = [
  Admits<NonNullable<IAutoMovieGarmentDeclaration["groups"]>[number], Row & {
    each: {
      points: { face: readonly [{
        type: "point";
        id: "corner{row}";
        x: { at: 0; plus: { step: "-{row}" } };
        y: 0;
      }] };
      runs: { face: readonly [{ id: "edge{row}"; from: "corner{row}"; allowance: 0 }] };
      ports: {
        "edge{row}": {
          spans: readonly [{ panel: "face"; edge: "edge{row}"; from: 0; to: 1 }];
          runs: readonly [{ piece: "face"; run: "edge{row}" }];
        };
      };
    };
    atSecond: { openings: { face: { "edge{row}": null } } };
  }>,
  Rejects<"uses" extends keyof IAutoMovieGarmentDeclaration.IGroupBody ? true : false>,
];

type Repeat = NonNullable<Model["repeats"]>[number];

/** Both axes can use named counts and distances in a single declaration. */
export type CrossRows = [
  Admits<Repeat, {
    parts: readonly ["post"];
    course: { type: "line"; along: "x"; align: "min" };
    count: Count;
    spacing: Length;
    cross: { along: "z"; count: Count; spacing: Length; first: 1 };
    enabled: Positive;
  }>,
  Rejects<{ along: "x"; count: Count } extends Repeat["cross"] ? true : false>,
  Rejects<{ along: "w"; count: 2; spacing: 1 } extends Repeat["cross"] ? true : false>,
  Rejects<Count extends IAutoMovieModelRepeat.ICross["count"] ? true : false>,
];

/** A contact direction belongs to the declaration. The placed fit carries a depth. */
export type ContactDepth = [
  Admits<NonNullable<Model["fits"]>[number]["contact"], { x: 0; y: 1; z: 0 }>,
  Rejects<"contact" extends keyof IAutoMovieModelFit ? true : false>,
  Rejects<Length extends IAutoMovieModelFit["depth"] ? true : false>,
];

/** A general publication has lost the source tag required for a part-only product. */
type BandSource = IAutoMovieCompilerModel.ISubject<"rollingBands">;
type Band = IAutoMovieModelProducts["rollingBands"][string];
type DeclaredBand = Extract<NonNullable<IAutoMoviePartAssembly["bands"]>[string], { interval: unknown }>;
type Marked = { middle: { use: "rim"; name: "mark" }; fractions: readonly [0.2, 1.8] };

export type RollingBandRequests = [
  Admits<DeclaredBand["interval"], readonly [0, Length]>,
  Admits<DeclaredBand["interval"], Marked>,
  Admits<IAutoMoviePartBand.IMarkedInterval, Marked>,
  Admits<DeclaredBand["interval"], { middle: Marked["middle"]; fractions: readonly [Count, 1] }>,
  Rejects<{ middle: Marked["middle"]; fractions: readonly [0] } extends DeclaredBand["interval"] ? true : false>,
  Rejects<Marked extends Band["interval"] ? true : false>,
  Admits<BandSource, { target: "part-model"; id: "wheel" }>,
  Rejects<{ target: "model"; id: "wheel" } extends BandSource ? true : false>,
  Rejects<IAutoMovieModelPublication extends BandSource ? true : false>,
  Admits<readonly [number, number], Band["interval"]>,
  Rejects<Length extends Band["radius"] ? true : false>,
];
