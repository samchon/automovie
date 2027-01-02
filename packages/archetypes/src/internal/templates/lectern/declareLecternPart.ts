import type {
  IAutoMovieModelDeclaration,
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
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeLectern } from "../../../templates/furniture/AutoMovieArchetypeLectern";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const INCH = 0.0254;

/** Declare a hollow cabinet under a reading surface that falls toward the speaker. */
export function declareLecternPart(
  params: AutoMovieArchetypeLectern.IPartParams = {},
): IAutoMoviePartAssembly {
  const { mass = 22.5, drawings, ...stated } = params;
  const width: Measure = stated.width ?? 23 * INCH;
  const depth: Measure = stated.depth ?? 15.75 * INCH;
  const height: Measure = stated.height ?? 46 * INCH;
  const slope: Measure = stated.slope ?? 15;
  const slab: Measure = stated.slab ?? 0.02;
  const panel: Measure = stated.panel ?? 0.018;
  const run: Measure = AutoMovieArchetypeMeasure.product([depth, AutoMovieArchetypeMeasure.cos(slope)]);
  const rise: Measure = AutoMovieArchetypeMeasure.product([depth, AutoMovieArchetypeMeasure.sin(slope)]);
  const seat: Measure = AutoMovieArchetypeMeasure.product([slab, AutoMovieArchetypeMeasure.cos(slope)]);
  const fall: Measure = AutoMovieArchetypeMeasure.product([panel, AutoMovieArchetypeMeasure.tan(slope)]);
  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const z: Measure = AutoMovieArchetypeMeasure.product([0.5, run]);
  const back: Measure = AutoMovieArchetypeMeasure.difference(height, seat);
  const front: Measure = AutoMovieArchetypeMeasure.difference(back, rise);
  const rear: Measure = AutoMovieArchetypeMeasure.product([-1, z]);
  const right: Measure = AutoMovieArchetypeMeasure.product([-1, x]);
  const insideLeft: Measure = AutoMovieArchetypeMeasure.difference(x, panel);
  const insideRight: Measure = AutoMovieArchetypeMeasure.sum([right, panel]);
  const oak = AutoMovieArchetypeMatter.weighed("oak");

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};

  const addLoft = (
    key: string,
    lo: Measure,
    hi: Measure,
    from: Measure,
    to: Measure,
    high: Measure,
    low: Measure,
    share: number,
  ): void => {
    const id = `body-${key}`;
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...oak,
        shape: {
          type: "loft",
          outer: [
            [
              { x: lo, y: 0, z: from },
              { x: hi, y: 0, z: from },
              { x: hi, y: high, z: from },
              { x: lo, y: high, z: from },
            ],
            [
              { x: lo, y: 0, z: to },
              { x: hi, y: 0, z: to },
              { x: hi, y: low, z: to },
              { x: lo, y: low, z: to },
            ],
          ],
        },
        weight: { type: "allocated", share },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    bodyPorts[`solid-${key}`] = AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support");
    joins[id] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `solid-${key}`),
      AutoMovieArchetypePart.ref(id, "origin"),
    );
  };

  addLoft("sideLeft", insideLeft, x, rear, z, back, front, 4);
  addLoft("sideRight", right, insideRight, rear, z, back, front, 4);
  addLoft("back", insideRight, insideLeft, rear, AutoMovieArchetypeMeasure.sum([rear, panel]), back, AutoMovieArchetypeMeasure.difference(back, fall), 6);
  addLoft("front", insideRight, insideLeft, AutoMovieArchetypeMeasure.difference(z, panel), z, AutoMovieArchetypeMeasure.sum([front, fall]), front, 5);

  const surfaceSites: Record<string, Site> = {
    top: AutoMovieArchetypeContact.top({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [0, AutoMovieArchetypeMeasure.product([0.5, slab]), 0],
        [0, 1, 0],
        [1, 0, 0],
      ),
      width,
      depth,
    }),
    face: AutoMovieArchetypeContact.edge({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [0, AutoMovieArchetypeMeasure.product([0.5, slab]), AutoMovieArchetypeMeasure.product([0.5, depth])],
        [0, 1, 0],
        [1, 0, 0],
      ),
      length: width,
    }),
  };
  uses["body-surface"] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
    element: {
      ...oak,
      shape: { type: "box", width, height: slab, depth },
      weight: { type: "allocated", share: 3.5 },
    },
    ports: {
      origin: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.quaternion(
          [0, AutoMovieArchetypeMeasure.product([-0.5, slab]), AutoMovieArchetypeMeasure.product([-0.5, depth])],
          [0, 0, 0, 1],
        ),
        "base",
      ),
      top: AutoMovieArchetypeLocalFrame.port(surfaceSites.top!.frame, "support"),
      face: AutoMovieArchetypeLocalFrame.port(surfaceSites.face!.frame, "support"),
    },
    sites: surfaceSites,
    ...(drawings?.["body-surface"] === undefined ? {} : { drawing: drawings["body-surface"] }),
  }));
  bodyPorts.surfaceMount = AutoMovieArchetypeLocalFrame.port(
    AutoMovieArchetypeLocalFrame.turns([0, back, rear], [{ axis: "x", degrees: slope }]),
    "support",
  );
  joins["body-surface"] = AutoMovieArchetypePart.fixed(
    AutoMovieArchetypePart.ref("body", "surfaceMount"),
    AutoMovieArchetypePart.ref("body-surface", "origin"),
  );
  ports.top = AutoMovieArchetypePart.ref("body-surface", "top");
  ports.face = AutoMovieArchetypePart.ref("body-surface", "face");
  sites.top = AutoMovieArchetypePart.ref("body-surface", "top");
  sites.face = AutoMovieArchetypePart.ref("body-surface", "face");

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts));
  type LecternDim = "width" | "depth" | "height" | "slope" | "slab" | "panel" | "run" | "pitch" | "rise" | "seat";
  const fixed: Partial<Record<LecternDim, number>> = {};
  for (const [k, v] of Object.entries({ width, depth, height, slope, slab, panel })) {
    if (typeof v === "number") fixed[k as LecternDim] = v;
  }
  const draw = AutoMovieArchetypeDraw.draw<LecternDim>({
    family: "lectern",
    units: {
      width: "m", depth: "m", height: "m", slope: "degrees", slab: "m", panel: "m",
      run: "m", pitch: "degrees", rise: "m", seat: "m",
    },
    fixed,
    laws: {
      run: AutoMovieArchetypeMeasure.product([{ dimension: "depth" }, AutoMovieArchetypeMeasure.cos({ dimension: "slope" })]),
      pitch: AutoMovieArchetypeMeasure.difference(90, { dimension: "slope" }),
      rise: AutoMovieArchetypeMeasure.product([{ dimension: "depth" }, AutoMovieArchetypeMeasure.cos({ dimension: "pitch" })]),
      seat: AutoMovieArchetypeMeasure.product([{ dimension: "slab" }, AutoMovieArchetypeMeasure.cos({ dimension: "slope" })]),
    },
    constraints: [
      AutoMovieArchetypeDraw.constraint<LecternDim>({
        terms: { width: 1, panel: -2 },
        minimum: 0,
        open: "minimum",
        reason: "The cabinet needs a positive clear width between its sides.",
      }),
      AutoMovieArchetypeDraw.constraint<LecternDim>({
        terms: { run: 1, panel: -2 },
        minimum: 0,
        open: "minimum",
        reason: "The cabinet needs a positive clear depth from front to back.",
      }),
      AutoMovieArchetypeDraw.constraint<LecternDim>({
        terms: { height: 1, rise: -1, seat: -1, panel: -2 },
        minimum: 0,
        open: "minimum",
        reason: "The cabinet needs a positive clear height at its lower front.",
      }),
    ],
  });
  return AutoMovieArchetypePart.assemble({
    draw,
    base: "body",
    uses,
    joins,
    ports,
    sites,
    totalKg: mass,
  });
}
