import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeWheelService as Service } from "../../../models/vehicles/land/AutoMovieArchetypeWheelService";
import { AutoMovieArchetypeContact as Contact } from "../../../primitives/AutoMovieArchetypeContact";
import { AutoMovieArchetypeHeldTool as Tool } from "../../../templates/AutoMovieArchetypeHeldTool";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** A socket with a hexagonal recess and a bar that stands clear of the wheel face. */
export function heldWrench(params: Service.IPartParams): IAutoMoviePartAssembly {
  const size = (name: Exclude<keyof Service.ISizes, "jackRise">): Measure =>
    params[name] ?? Service.REFERENCE[name];
  const minus = (left: Measure, right: Measure): Measure => ({ operator: "-", left, right });
  const plus = (left: Measure, right: Measure): Measure => ({ operator: "+", left, right });
  const head = size("fastenerHead");
  const outer = size("socketOuterRadius");
  const back = size("socketBack");
  const radius = size("barRadius");
  const bore = plus(size("fastenerRadius"), size("socketClearance"));
  const face = minus(minus(minus(size("width"), size("pilotLength")), size("clampThickness")), head);
  const bar = plus(face, size("barStandoff"));
  const identity = [0, 0, 0, 1] as const;
  // The half turn interchanges X and Y. Keep the same product 2xy = 1 as the socket frame.
  const across = [Math.SQRT1_2, 0.5 / Math.SQRT1_2, 0, 0] as const;
  const port = (
    x: Measure, y: Measure, turn: readonly [number, number, number, number],
    accepts: IAutoMoviePartPort["accepts"] = "support",
  ): IAutoMoviePartPort => ({ frame: { xyz: [x, y, 0], xyzw: turn }, accepts });
  const drive = port(0, 0, across, "both");
  const grip = port(bar, size("gripPlace"), across);
  const body = A.frame({
    base: port(0, 0, identity, "base"), drive, grip,
    wall: port(minus(0, head), 0, across), back: port(0, 0, across),
    extension: port(back, 0, across), bar: port(bar, 0, identity),
  }, {
    drive: { frame: drive.frame, surface: { type: "round", radius: bore } },
    grip: Contact.of({ frame: grip.frame, shape: { type: "grip", length: size("gripLength"), radius } }),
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
      at: A.ref("body", name),
      demand: { mount: "origin" },
      part: A.leaf({
        element: {
          material: "steel", color: "#8a8d91", roughness: 0.45, weight: { type: "allocated" },
          shape: {
            type: "tube", ...(hex ? { segments: 6 } : {}),
            stations: [{ y: 0, outer: width, inner }, { y: length, outer: width, inner }],
          },
        },
        ports: { origin: port(0, 0, identity, "base") },
        ...(drawing === undefined ? {} : { drawing }),
      }),
    };
  };
  return Tool.part({
    base: "body",
    handle: body,
    fittings: {
      "body-wall": tube("wall", outer, head, bore, true),
      "body-back": tube("back", outer, back, 0, true),
      "body-extension": tube("extension", size("extensionRadius"), minus(bar, back), 0),
      "body-bar": tube("bar", radius, size("barLength"), 0),
    },
    grips: { grip: A.ref("body", "grip") },
    ends: { drive: A.ref("body", "drive") },
    ports: { base: A.ref("body", "base"), drive: A.ref("body", "drive"), grip: A.ref("body", "grip") },
    totalKg: params.mass ?? 1.5,
    rig: {},
  });
}
