import type {
  IAutoMovieDressing,
  IAutoMovieGarmentDeclaration,
  IAutoMovieHumanInput,
  IAutoMovieHumanPose,
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelReader,
  IAutoMovieModelPhysics,
  IAutoMovieModelPoseRequest,
  IAutoMovieModelSpanRequest,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieCompiler } from "../../index";

/** One authored height drives three profile rows for every independent draw. */
declare const draw: IAutoMovieModelDraw<"height">;
declare const rim: IAutoMovieModelDeclaration;
const location = { file: "parts.ts", line: 1, column: 1 };
const compiler = new AutoMovieCompiler();
declare const original: IAutoMovieHumanInput;
declare const wearer: IAutoMovieHumanInput;
declare const garment: IAutoMovieDressing.ILayer;
declare const chord: number;
declare const coverage: NonNullable<IAutoMovieDressing["coverage"]>;
declare const frame: IAutoMovieRigidTransform;
const contact = {
  type: "skin", id: "contact", location, human: wearer, construction: "conic",
  detail: "contact", chord, piecesChord: chord,
} as const;
const dressing = {
  type: "dressing", id: "uniform", location, wearer: contact, coverage,
  layers: [{ ...garment, cutFor: original, at: { type: "section", name: "waist" } }],
} satisfies IAutoMovieDressing;
const drawSkin = { ...contact, id: "portrait", detail: "draw" } as const;
compiler.add(contact);
const guest = {
  id: "guest", location, actions: [],
  source: { type: "spawn", subject: dressing, frame },
  skins: { draw: drawSkin, contact: { type: "reference", target: "skin", id: contact.id, location } },
} satisfies IAutoMovieMotionPerformance.IPerformer;
compiler.motion.prepare({ type: "performance", id: "fit", location, performers: [guest] },
  { display: ["guest"], shapes: ["guest"] });
// @ts-expect-error The contact role cannot substitute a draw-only request.
({ ...guest, skins: { contact: drawSkin } } satisfies IAutoMovieMotionPerformance.IPerformer);
const pose = { legs: { left: { knee: { flexion: 90 } }, right: {} } } satisfies IAutoMovieHumanPose;
const oneSide = { legs: { left: { knee: { flexion: 90 } } } } satisfies IAutoMovieHumanInput.IPose;
compiler.model.product(wearer, { type: "kinematics", pose: oneSide });
compiler.model.product(wearer, { type: "control", path: "legs.left.knee.rotation", pose });
compiler.model.product(wearer, {
  type: "kinematics", pose, joints: ["atlas", "leftScapula", "leftMidfoot", "leftToe2Distal"],
});
const measures = compiler.model.product(wearer, { type: "anthropometry" });
if (measures.success)
  for (const measure of Object.values(measures.value))
    if (measure.type === "missing") measure.reason satisfies string;
    else if (measure.type === "estimated") measure.source satisfies string;
const skin = compiler.model.product(contact, { type: "skin" });
if (skin.success) skin.value.joints.map(joint => [joint.pivot, joint.inverseBind]);
const dressed = compiler.model.product(dressing, { type: "dressed", pose });
if (dressed.success) {
  dressed.value.coverage.map(row => [row.mesh, row.triangle, row.layers]);
  for (const region of dressed.value.report?.regions ?? []) {
    if (region.name === "chest" || region.name === "pelvis")
      [region.required, region.uncovered, region.unresolved, region.reason, region.success];
    // @ts-expect-error A failed area measurement may have a reason.
    region.reason satisfies null;
  }
}
// @ts-expect-error A dressing query needs the selected layers and wearer.
compiler.model.product(wearer, { type: "dressed", pose });
// @ts-expect-error A control query cannot silently substitute an unrecognized channel.
compiler.model.product(wearer, { type: "control", path: "legs.left.knee.unknown", pose });
const height = { dimension: "height", location } as const;
const tee = {
  type: "model", id: "tee", name: "tee", location, draw, physics: null,
  parts: [{
    id: "profile", drawn: true, shape: {
      type: "revolution", segments: 16,
      profile: [
        { x: 0.002, y: { operator: "-", left: height, right: 0.003, location } },
        { x: 0.004, y: { operator: "+", left: height, right: 0.00045, location } },
        { x: 0, y: height },
      ],
    },
  }],
} satisfies IAutoMovieModelDeclaration<string, "height">;
compiler.model.compile(tee);
const literal = { part: "rim-0" } satisfies IAutoMovieModelAnchor;
const first = { part: { path: ["rim"], feature: 0 } } satisfies IAutoMovieModelAnchor;
const blade = {
  part: { path: ["hull/port", "blade"], feature: "edge" },
  station: { section: 1, angle: 0, axes: [{ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }] },
} satisfies IAutoMovieModelAnchor;
compiler.model.product({ ...rim, origin: { ...first, location } }, { type: "features" });
compiler.model.product({ ...rim, origin: { ...literal, location } }, { type: "features" });
compiler.model.compile({ ...rim, origin: { ...blade, location } });
// @ts-expect-error An empty path cannot identify an assembly or part.
({ part: { path: [], feature: 0 } } satisfies IAutoMovieModelAnchor);
// @ts-expect-error A draw expression cannot invoke an arbitrary function.
({ operator: "call", left: height, right: 1, location } satisfies IAutoMovieModelDeclaration.IArithmetic<"height">);
const result = compiler.model.compile(rim);
if (result.success) {
  // @ts-expect-error A published part list cannot be reordered in place.
  result.value.model.parts.pop();
  compiler.model.product(result.value, { type: "convexCells" });
  const prepared: ReturnType<AutoMovieCompiler["model"]["prepare"]> =
    compiler.model.prepare(result.value, { tables: ["pose", "span"], sites: [] });
  if (prepared.success) {
    const state: IAutoMovieModelReader.IState = {};
    const samples: IAutoMovieModelReader.IBatch<readonly [
      IAutoMovieModelPoseRequest,
      IAutoMovieModelSpanRequest,
    ]> = prepared.value.batch([{ type: "pose", state }, { type: "span", state, line: "tether" }]);
    if (samples[0].success) samples[0].value.parts;
    if (samples[1].success) {
      samples[1].value.span;
      // @ts-expect-error A line measurement never yields posed parts.
      samples[1].value.parts;
    }
  }
}

declare const material: IAutoMovieModelPhysics;
declare const coefficient: number;
const wheel: IAutoMovieModelDraw<"diameter" | "radius"> = {
  family: "wheel",
  units: { diameter: "m", radius: "m" },
  bands: {
    diameter: { rows: { first: { diameter: 1 }, second: { diameter: 2 } },
      dimension: "diameter", unit: "m", source: "wheel sizes" },
  },
  laws: { radius: { operator: "/", left: { dimension: "diameter" }, right: 2 } },
};
compiler.model.product({
  ...rim, draw: wheel,
  physics: { ...material, drag: { coefficient, area: { type: "circle", diameter: { dimension: "diameter" } } } },
}, { type: "drag" });
declare const pattern: IAutoMovieGarmentDeclaration;
const patternFigures: readonly IAutoMovieGarmentDeclaration.IFigure[] = [
  { id: "drop", value: 0.2 },
  { id: "lean", value: { type: "product", values: [{ type: "tan", degrees: 6 }, "drop"] } },
  { id: "width", value: { type: "sum", values: ["lean", "drop"] } },
  { id: "limit", value: { type: "leastBy", values: [
    { by: "width", value: "drop" }, { by: "drop", value: "lean" },
  ] } },
];
compiler.model.product({ ...pattern, figures: patternFigures }, { type: "cut" });
// @ts-expect-error A named figure cannot dispatch an arbitrary calculation.
({ type: "evaluate", values: ["drop"] } satisfies IAutoMovieGarmentDeclaration.Formula);
const layers: IAutoMovieDressing["layers"] = [{ ...garment, color: "#124155" }];
const wearerProduct: ReturnType<AutoMovieCompiler["model"]["product"]> =
  compiler.model.product({ ...dressing, layers }, { type: "layers" });
if (!wearerProduct.success)
  for (const error of wearerProduct.errors)
    if (error.kind === "stretch") [error.segments, error.expected];
