import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeUmbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";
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

type UmbrellaDimension =
  | AutoMovieArchetypeUmbrella.Dimension
  | "canopyRadius"
  | "droop"
  | "rib";

type Declaration = IAutoMovieModelDeclaration<
  AutoMovieArchetypeUmbrella.Affordance,
  UmbrellaDimension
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

/** The opened rib's droop below horizontal, degrees. */
const DROOP: number = 90 - UMBRELLA_RUNNER_OPEN;

/** A stick umbrella standing on its handle, open or furled. */
export function createUmbrellaArchetype(
  params: AutoMovieArchetypeUmbrella.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeUmbrella.Affordance> {
  const open: boolean = params.open === true;
  const form: Form = open ? declareCanopy() : declareFurled();
  const gripDiameter = { dimension: "gripDiameter" } as const;
  const fixed: Partial<Record<string, number>> = {};
  if (params.length !== undefined) fixed.length = params.length;
  if (params.canopy !== undefined) fixed.canopy = params.canopy;
  if (params.gripDiameter !== undefined)
    fixed.gripDiameter = params.gripDiameter;
  if (params.mass !== undefined) fixed.mass = params.mass;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "umbrella",
    name: open ? "open umbrella" : "umbrella",
    draw: {
      family: "umbrella",
      units: open
        ? UMBRELLA_UNITS
        : {
            ...UMBRELLA_UNITS,
            canopyRadius: "m",
            droop: "degrees",
            rib: "m",
          },
      seed,
      fixed,
      limits: {
        gripDiameter: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Measured umbrella handle grip diameter",
        },
      },
      choices: {
        model: {
          value: params.model,
          options: {
            classic: {
              figures: open
                ? UMBRELLA_MODELS.classic
                : { ...UMBRELLA_MODELS.classic, droop: DROOP },
            },
            exec: {
              figures: open
                ? UMBRELLA_MODELS.exec
                : { ...UMBRELLA_MODELS.exec, droop: DROOP },
            },
          },
        },
      },
      ...(open
        ? {}
        : {
            laws: {
              canopyRadius: {
                operator: "*",
                left: 0.5,
                right: { dimension: "canopy" },
              },
              rib: {
                type: "incline",
                run: "canopyRadius",
                angle: "droop",
              },
            },
          }),
    },
    parts: [
      {
        id: "handle",
        shape: {
          type: "cylinder",
          radius: { operator: "*", left: 0.5, right: gripDiameter },
          height: UMBRELLA_HANDLE,
        },
        color: "#3a2a1e",
      },
      {
        id: "shaft",
        shape: {
          type: "cylinder",
          radius: UMBRELLA_SHAFT,
          height: {
            operator: "-",
            left: { dimension: "length" },
            right: UMBRELLA_HANDLE,
          },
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
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}

/** The spread cloth, a disc of the open diameter under the shaft's top. */
function declareCanopy(): Form {
  const diameter = { dimension: "canopy" } as const;
  return {
    parts: [
      {
        id: "canopy",
        shape: {
          type: "cylinder",
          radius: { operator: "*", left: 0.5, right: diameter },
          height: UMBRELLA_CANOPY,
        },
        color: CLOTH,
        // Authored, against the other parts: folded cloth beside the shaft.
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
function declareFurled(): Form {
  const rib = { dimension: "rib" } as const;
  const crank = {
    operator: "*",
    left: UMBRELLA_RUNNER_STRETCHER_AT,
    right: rib,
  } as const;
  const rod = {
    operator: "*",
    left: UMBRELLA_RUNNER_STRETCHER,
    right: rib,
  } as const;
  const drop = {
    operator: "-",
    left: { operator: "*", left: -1, right: crank },
    right: rod,
  } as const;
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
