import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelDrawingFinish,
  IAutoMovieModelScaleProfile,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieModelShapeLoft,
  IAutoMovieModelShapePath,
  IAutoMovieModelShapeTube,
  IAutoMoviePartLeaf,
} from "../..";

type Admits<Contract, Input extends Contract> = Input;
type Rejects<Assignable extends false> = Assignable;
type Dimension = "span" | "count" | "angle";
type Span = { dimension: "span" };
type Count = { dimension: "count" };
type Angle = { dimension: "angle" };
type Enabled = { operator: ">"; left: Count; right: 0 };
type Model = IAutoMovieModelDeclaration<string, Dimension>;
type Solid = Model["parts"][number]["shape"];
type Leaf = IAutoMoviePartLeaf["element"]["shape"];
type Bound<T> = IAutoMovieModelDeclaration.IBind<T, Dimension>;

// Pass the same symbolic inputs through the model and leaf shape unions.
// A resolved shape must contain only numbers in its measurement slots.
type Winding = {
  start: Angle;
  turns: Count;
  radius: Span;
  rise: Span;
  segmentsPerTurn: 12;
};
type Grid = { rings: Count; pitch: Span; radius: 0.01; segments: 8 };
type Interval = { degrees: Angle; widest: "finish"; intervals: Count };
type Order = {
  sections: readonly [{ at: 0 }, { at: 0.5; enabled: Enabled }, { at: 1 }];
  knots: readonly [{ at: 0 }, { at: 2 }, { at: 1 }];
};
type Shapes = Solid | Leaf;

export type DimensionalShapes = [
  Admits<Extract<Solid, { type: "path" }>["helix"], Winding>,
  Admits<Extract<Leaf, { type: "path" }>["helix"], Winding>,
  Admits<Extract<Solid, { type: "extrusion" }>["holeGrid"], Grid>,
  Admits<Extract<Leaf, { type: "extrusion" }>["holeGrid"], Grid>,
  Admits<Extract<Solid, { type: "tube" }>["stations"][number]["ellipse"], Interval>,
  Admits<Extract<Leaf, { type: "tube" }>["stations"][number]["ellipse"], Interval>,
  Admits<Extract<Solid, { type: "loft" }>["order"], Order>,
  Admits<Extract<Leaf, { type: "loft" }>["order"], Order>,
  Admits<Bound<IAutoMovieModelDrawing.ILoop>["order"], Order>,
  Rejects<Winding extends IAutoMovieModelShapePath.IHelix ? true : false>,
  Rejects<Grid extends IAutoMovieModelShapeExtrusion.IHoleGrid ? true : false>,
  Rejects<Interval extends IAutoMovieModelShapeTube.IEllipse ? true : false>,
  Rejects<Order extends IAutoMovieModelShapeLoft.IOrder ? true : false>,
  Rejects<{ widest: "middle"; degrees: 45; intervals: 3 } extends
    Extract<Shapes, { type: "tube" }>["stations"][number]["ellipse"] ? true : false>,
];

type Samples = readonly [readonly [0, 1], readonly [1, 0.5]];
type Profile = {
  samples: Samples;
  span: readonly [0.25, 0.75];
  length: Span;
  radii: readonly [Span, 0.1];
};
type Drawing = NonNullable<Model["drawings"]>[number]["form"];
type Finish = Extract<Drawing, { type: "finish" }>;
type LeafFinish = Extract<IAutoMoviePartLeaf["drawing"], { type: "finish" }>;

type Rectangle = IAutoMovieModelDrawingFinish.IRectangle;

/** The drawing resolves a radius or two independent shares before it builds each section. */
export type RectangleCorners = [
  Admits<Rectangle["round"], 0.25>,
  Admits<Rectangle["round"], readonly [0.3, 0.4]>,
  Admits<Bound<Rectangle>["round"], readonly [{ operator: "/"; left: 1; right: Count }, 0.25]>,
  Rejects<readonly [number] extends Rectangle["round"] ? true : false>,
  Rejects<readonly [Count, number] extends Rectangle["round"] ? true : false>,
];

/** Profiles share scale samples, while cuts, axes and guards retain their own domains. */
export type DrawingProfiles = [
  Admits<IAutoMovieModelScaleProfile["samples"], Samples>,
  Admits<Extract<Drawing, { type: "revolve" }>["profile"][number], Profile>,
  Admits<Extract<IAutoMoviePartLeaf["drawing"], { type: "revolve" }>["profile"][number], Profile>,
  Admits<Bound<IAutoMovieModelDrawingFinish.IDrawn>["scale"], { axis: "v"; samples: Samples }>,
  Admits<Finish["bodies"][number]["enabled"], Enabled>,
  Admits<LeafFinish["bodies"][number]["enabled"], Enabled>,
  Rejects<Profile extends IAutoMovieModelDrawing.IRadialSpan ? true : false>,
  Rejects<{ axis: "z"; samples: Samples } extends IAutoMovieModelDrawingFinish.IAxisScale ? true : false>,
];

/** A constant expression can bound a linear row. A draw input cannot become a bound. */
export type LinearBounds = [
  Admits<IAutoMovieModelConstraint<Dimension>["maximum"], { operator: "/"; left: 1; right: 2 }>,
  Rejects<Span extends IAutoMovieModelConstraint<Dimension>["minimum"] ? true : false>,
];
