import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeKerb } from "../../../templates/architecture/AutoMovieArchetypeKerb";
import { KERB_CONSTANTS } from "./KERB_CONSTANTS";
const { KERB_BANDS, KERB_COLOR, KERB_FORMS, KERB_REFERENCE, KERB_UNITS } = KERB_CONSTANTS;

type Dimension = AutoMovieArchetypeKerb.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;

const mul = AutoMovieArchetypeMeasure.product;
const diff = AutoMovieArchetypeMeasure.difference;
const BLOCK_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.05 });

function levelSection(y: M, length: M, depth: M) {
  const half: M = mul([0.5, length]);
  const neg: M = mul([-0.5, length]);
  return [
    { x: neg, y, z: 0 },
    { x: half, y, z: 0 },
    { x: half, y, z: depth },
    { x: neg, y, z: depth },
  ];
}

/** Declare a road kerb or free-standing concrete step as a reusable part. */
export function declareKerbPart(
  params: AutoMovieArchetypeKerb.IPartParams = { kind: "kerb" },
): IAutoMoviePartAssembly {
  const kind = params.kind ?? "kerb";
  const form = params.form ?? KERB_FORMS[kind];
  const ref = KERB_REFERENCE[kind];
  const color = params.color ?? form.color ?? KERB_COLOR;
  const battered = params.batterWidth !== undefined || params.batterHeight !== undefined;

  const height: M = params.height ?? ref.height;
  const unitHeight: M = params.unitHeight ?? ("unitHeight" in ref ? ref.unitHeight : height);
  const depth: M = params.depth ?? ref.depth;
  const length: M = params.length ?? ref.length;
  const mass: M = params.mass ?? ref.mass;
  const batterWidth: M = params.batterWidth ?? 0;
  const batterHeight: M = params.batterHeight ?? 0;

  const whole: M = form.bedded ? unitHeight : height;
  const tread: M = battered ? diff(depth, batterWidth) : depth;
  const topSite = AutoMovieArchetypeContact.pad({
    width: length,
    depth: tread,
    frame: AutoMovieArchetypeLocalFrame.facing([0, height, mul([0.5, tread])], [0, 1, 0], [1, 0, 0]),
  });
  const edgeSite = AutoMovieArchetypeContact.edge({
    length,
    frame: AutoMovieArchetypeLocalFrame.facing([0, height, tread], [0, 1, 0], [1, 0, 0]),
  });

  const blockLeaf: IAutoMoviePartLeaf = battered
    ? AutoMovieArchetypePart.leaf({
        element: {
          shape: {
            type: "loft",
            outer: [
              levelSection(0, length, depth),
              levelSection(diff(whole, batterHeight), length, depth),
              levelSection(whole, length, tread),
            ],
          },
          material: "concrete",
          color,
          weight: { type: "allocated", share: 1 },
        },
        ports: { origin: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "base" } },
      })
    : AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width: length, height: whole, depth },
          material: "concrete",
          color,
          weight: { type: "allocated", share: 1 },
        },
        ports: { origin: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "base" } },
        drawing: BLOCK_DRAWING,
      });

  const blockMount = battered
    ? AutoMovieArchetypeLocalFrame.turns([0, diff(height, whole), 0], [])
    : AutoMovieArchetypeLocalFrame.turns([0, diff(height, mul([0.5, whole])), mul([0.5, depth])], []);

  const numeric: Record<string, number> = {};
  for (const [k, v] of Object.entries({ height, depth, length, mass, ...(form.bedded ? { unitHeight } : {}), ...(battered ? { batterWidth, batterHeight } : {}) })) {
    if (typeof v === "number") numeric[k] = v;
  }
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    height: AutoMovieArchetypeDraw.limitPositive("m", "The block has a height."),
    depth: AutoMovieArchetypeDraw.limitPositive("m", "The block has a depth."),
    length: AutoMovieArchetypeDraw.limitPositive("m", "The block has a length."),
    mass: AutoMovieArchetypeDraw.limitPositive("kg", "The block has a mass."),
    ...(form.bedded ? { unitHeight: AutoMovieArchetypeDraw.limitPositive("m", "The bedded kerb has a whole height.") } : {}),
    ...(battered
      ? {
          batterWidth: AutoMovieArchetypeDraw.limitRange("m", 0, "depth", "The batter leaves a top to step on."),
          batterHeight: AutoMovieArchetypeDraw.limitRange("m", 0, form.bedded ? "unitHeight" : "height", "The batter ends above the block's foot."),
        }
      : {}),
  };
  const constraints: readonly IAutoMovieModelConstraint<Dimension>[] = form.bedded
    ? [{ terms: { unitHeight: 1, height: -1 }, minimum: 0, reason: "The kerb reaches down to the road." }]
    : [];

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "kerb",
      units: KERB_UNITS,
      bands: params.form === undefined ? KERB_BANDS[kind] : {},
      fixed: numeric,
      limits,
      constraints,
    }),
    uses: {
      frame: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "both" },
            [form.name]: { frame: blockMount, accepts: "support" },
            top: { frame: topSite.frame, accepts: "support" },
            edge: { frame: edgeSite.frame, accepts: "support" },
          },
          { top: topSite, edge: edgeSite },
        ),
      ),
      [form.name]: AutoMovieArchetypePart.use(blockLeaf),
    },
    joins: {
      [form.name]: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", form.name), AutoMovieArchetypePart.ref(form.name, "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      top: AutoMovieArchetypePart.ref("frame", "top"),
      edge: AutoMovieArchetypePart.ref("frame", "edge"),
    },
    sites: {
      top: AutoMovieArchetypePart.ref("frame", "top"),
      edge: AutoMovieArchetypePart.ref("frame", "edge"),
    },
    totalKg: mass,
  });
}
