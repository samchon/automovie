import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeUmbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";
import { combine } from "../model-laws/combine";
import { UMBRELLA_BANDS } from "./UMBRELLA_BANDS";
import { UMBRELLA_CANOPY } from "./UMBRELLA_CANOPY";
import { UMBRELLA_HANDLE } from "./UMBRELLA_HANDLE";
import { UMBRELLA_MODELS } from "./UMBRELLA_MODELS";
import { UMBRELLA_RUNNER_OPEN } from "./UMBRELLA_RUNNER_OPEN";
import { UMBRELLA_RUNNER_RIBS } from "./UMBRELLA_RUNNER_RIBS";
import { UMBRELLA_RUNNER_STEP } from "./UMBRELLA_RUNNER_STEP";
import { UMBRELLA_RUNNER_STRETCHER } from "./UMBRELLA_RUNNER_STRETCHER";
import { UMBRELLA_RUNNER_STRETCHER_AT } from "./UMBRELLA_RUNNER_STRETCHER_AT";
import { UMBRELLA_SHAFT } from "./UMBRELLA_SHAFT";
import { UMBRELLA_UNITS } from "./UMBRELLA_UNITS";

type Declaration = IAutoMovieModelDeclaration<
  AutoMovieArchetypeUmbrella.Affordance,
  AutoMovieArchetypeUmbrella.Dimension
>;

type Form = Required<
  Pick<Declaration, "parts" | "connections" | "joints" | "sites">
> &
  Pick<Declaration, "repeats">;

const METAL: string = "#2c2f33";
const CLOTH: string = "#1f2a44";

/** The notch at the shaft's top, where the canopy ends and the ribs hang. */
const NOTCH = { part: "shaft", align: { y: "max" } } as const;

/** The runner's radius, which is also the ribs' distance from the axis, metres. */
const RUNNER: number = 0.012;

/** A stick umbrella standing on its handle, open or furled. */
export function createUmbrellaArchetype(
  params: AutoMovieArchetypeUmbrella.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeUmbrella.Affordance,
  AutoMovieArchetypeUmbrella.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeUmbrella.Dimension,
    { model: AutoMovieArchetypeUmbrella.Model }
  >({
    family: "umbrella",
    units: UMBRELLA_UNITS,
    seed,
    fixed: params,
    bands: UMBRELLA_BANDS,
    choices: {
      model: {
        value: params.model,
        options: {
          classic: { figures: UMBRELLA_MODELS.classic },
          exec: { figures: UMBRELLA_MODELS.exec },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  const { length, canopy, gripDiameter, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeUmbrella.Dimension, number>>;
  const open: boolean = params.open === true;
  const form: Form = open ? declareCanopy(canopy) : declareFurled(canopy);
  return AutoMovieArchetype.compile({
    id: params.id,
    name: open ? "open umbrella" : "umbrella",
    dimensions: dimensions.value,
    parts: [
      {
        id: "handle",
        shape: {
          type: "cylinder",
          radius: combine([0.5, gripDiameter]),
          height: UMBRELLA_HANDLE,
        },
        color: "#3a2a1e",
      },
      {
        id: "shaft",
        shape: {
          type: "cylinder",
          radius: UMBRELLA_SHAFT,
          height: combine([1, length], [-1, UMBRELLA_HANDLE]),
        },
        color: METAL,
      },
      ...form.parts,
    ],
    repeats: form.repeats,
    connections: [
      {
        parent: { part: null },
        child: { part: "handle", align: { y: "min" } },
      },
      {
        parent: { part: "handle", align: { y: "max" } },
        child: { part: "shaft", align: { y: "min" } },
      },
      ...form.connections,
    ],
    joints: form.joints,
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: gripDiameter,
        length: UMBRELLA_HANDLE,
      },
      ...form.sites,
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  });
}

/** The spread cloth, a disc of the open diameter under the shaft's top. */
function declareCanopy(diameter: number): Form {
  return {
    parts: [
      {
        id: "canopy",
        shape: {
          type: "cylinder",
          radius: combine([0.5, diameter]),
          height: UMBRELLA_CANOPY,
        },
        color: CLOTH,
        density: 0.1,
      },
    ],
    connections: [
      { parent: NOTCH, child: { part: "canopy", align: { y: "max" } } },
    ],
    joints: [],
    sites: [
      {
        id: "canopy",
        kind: "surface",
        at: { part: "canopy", align: { y: "max" } },
        width: diameter,
        depth: diameter,
      },
    ],
  };
}

/** The ribs hanging along the shaft, and the runner that raises them. */
function declareFurled(canopy: number): Form {
  // A rib is as long as makes the ribs opened to `OPEN` span the canopy: half
  // the canopy over the cosine of the opened rib's droop below level.
  const rib: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 0.5, powers: { canopy: 1 }, cosines: { droop: -1 } },
      ],
    },
    { canopy, droop: combine([90, 1], [-1, UMBRELLA_RUNNER_OPEN]) },
  );
  const crank: number = combine([UMBRELLA_RUNNER_STRETCHER_AT, rib]);
  const rod: number = combine([UMBRELLA_RUNNER_STRETCHER, rib]);
  const drop: number = combine([-1, crank], [-1, rod]);
  return {
    parts: [
      {
        id: "runner",
        shape: { type: "cylinder", radius: RUNNER, height: 0.03 },
        color: METAL,
      },
      {
        id: "rib",
        shape: { type: "box", width: 0.004, height: rib, depth: 0.004 },
        color: CLOTH,
      },
    ],
    repeats: [
      {
        parts: ["rib"],
        at: NOTCH,
        course: { type: "circle" },
        count: UMBRELLA_RUNNER_RIBS,
        // Each copy's frame is turned to its heading, so the hinge is stated once.
        joints: [
          {
            id: "rib",
            kind: "hinge",
            at: { part: "rib", align: { y: "max" }, turn: { x: 90, z: 90 } },
            travel: UMBRELLA_RUNNER_OPEN,
            carries: ["rib"],
            rides: null,
            follows: {
              type: "slider-crank",
              id: "runner",
              crank,
              rod,
              step: UMBRELLA_RUNNER_STEP,
            },
          },
        ],
      },
    ],
    connections: [
      {
        parent: { ...NOTCH, offset: { y: drop } },
        child: { part: "runner" },
      },
      {
        parent: { part: null, offset: { z: RUNNER } },
        child: { part: "rib", align: { y: "max" } },
      },
    ],
    joints: [
      {
        id: "runner",
        kind: "slider",
        at: {
          part: "runner",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: ["runner"],
        rides: null,
      },
    ],
    sites: [],
  };
}
