import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeWheelService } from "../../../../../templates/vehicles/AutoMovieArchetypeWheelService";
import { WHEEL_SERVICE_SIZE } from "../../wheel-service/WHEEL_SERVICE_SIZE";
import { AutoMovieArchetypeContact } from "../../../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeHeldTool } from "../../../../../templates/mechanisms/AutoMovieArchetypeHeldTool";
import { facing } from "../mechanism/facing";
import { partPort } from "../partPort";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** A socket with a hexagonal recess and a bar that stands clear of the wheel face. */
export function heldWrench(params: AutoMovieArchetypeWheelService.IPartParams = {}): IAutoMoviePartAssembly {
  const size = (name: Exclude<keyof AutoMovieArchetypeWheelService.ISizes, "jackRise">): Measure =>
    params[name] ?? WHEEL_SERVICE_SIZE[name];
  const minus = (left: Measure, right: Measure): Measure => ({ operator: "-", left, right });
  const plus = (left: Measure, right: Measure): Measure => ({ operator: "+", left, right });
  const head = size("fastenerHead");
  const outer = size("socketOuterRadius");
  const back = size("socketBack");
  const radius = size("barRadius");
  const bore = plus(size("fastenerRadius"), size("socketClearance"));
  const face = minus(minus(minus(size("width"), size("pilotLength")), size("clampThickness")), head);
  const bar = plus(face, size("barStandoff"));
  const across = facing("+x", "+y");
  const port = (
    x: Measure, y: Measure, turn?: typeof across,
    accepts: IAutoMoviePartPort["accepts"] = "support",
  ): IAutoMoviePartPort => partPort([x, y, 0], accepts, turn);
  const drive = port(0, 0, across, "both");
  const grip = port(bar, size("gripPlace"), across);
  const body = AutoMovieArchetypePart.frame({
    base: port(0, 0, undefined, "base"), drive, grip,
    wall: port(minus(0, head), 0, across), back: port(0, 0, across),
    extension: port(back, 0, across), bar: port(bar, 0),
  }, {
    drive: { frame: drive.frame, surface: { type: "round", radius: bore } },
    grip: AutoMovieArchetypeContact.of({ frame: grip.frame, shape: { type: "grip", length: size("gripLength"), radius } }),
  });
  const eased: IAutoMoviePartLeaf["drawing"] = {
    type: "finish", unit: "x", bodies: [{ form: {
      type: "turned", axis: "y",
      meridian: [[0.86, 0], [0.96, 0.03], [1, 0.08], [1, 0.92], [0.96, 0.97], [0.86, 1]],
    } }],
  };
  const tube = (name: string, width: Measure, length: Measure, inner: Measure, hex = false) => {
    const drawing = params.drawings?.["body-" + name] ?? (hex ? undefined : eased);
    return {
      at: AutoMovieArchetypePart.ref("body", name),
      demand: { mount: "origin" },
      part: AutoMovieArchetypePart.leaf({
        element: {
          material: "steel", color: "#8a8d91", roughness: 0.45, weight: { type: "allocated" },
          shape: {
            type: "tube", ...(hex ? { segments: 6 } : {}),
            stations: [{ y: 0, outer: width, inner }, { y: length, outer: width, inner }],
          },
        },
        ports: { origin: port(0, 0, undefined, "base") },
        ...(drawing === undefined ? {} : { drawing }),
      }),
    };
  };
  return AutoMovieArchetypeHeldTool.part({
    base: "body",
    handle: body,
    fittings: {
      "body-wall": tube("wall", outer, head, bore, true),
      "body-back": tube("back", outer, back, 0, true),
      "body-extension": tube("extension", size("extensionRadius"), minus(bar, back), 0),
      "body-bar": tube("bar", radius, size("barLength"), 0),
    },
    grips: { grip: AutoMovieArchetypePart.ref("body", "grip") },
    ends: { drive: AutoMovieArchetypePart.ref("body", "drive") },
    ports: { base: AutoMovieArchetypePart.ref("body", "base"), drive: AutoMovieArchetypePart.ref("body", "drive"), grip: AutoMovieArchetypePart.ref("body", "grip") },
    totalKg: params.mass ?? 1.5,
    rig: {},
  });
}
