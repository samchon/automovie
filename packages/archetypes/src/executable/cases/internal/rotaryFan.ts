import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeRotor as Rotor } from "../../../templates/AutoMovieArchetypeRotor";

/** A fan turning about +Y with either one opposed pair or two perpendicular pairs. */
export function rotaryFan(length: number, blades: 2 | 4): IAutoMoviePartAssembly {
  const port = (x: IAutoMovieModelDeclaration.IExpression<string>, z = 0, y = 0, w = 1): IAutoMoviePartPort => ({
    accepts: "both", frame: { xyz: [x, 0, z], xyzw: [0, y, 0, w] },
  });
  const hub = A.leaf({
    element: {
      shape: { type: "tube", stations: [{ y: -0.01, outer: 0.04 }, { y: 0.01, outer: 0.04 }] },
      material: "steel", weight: { type: "density", kgPerM3: 7800 },
    },
    ports: {
      centre: port(0), right: port(0.04), left: port(-0.04, 0, 1, 0),
      ...(blades === 4 ? {
        back: port(0, -0.04, Math.SQRT1_2, Math.SQRT1_2),
        front: port(0, 0.04, -Math.SQRT1_2, Math.SQRT1_2),
      } : {}),
    },
  });
  const blade = A.leaf({
    element: {
      shape: { type: "box", width: length, height: 0.006, depth: 0.032 },
      material: "wood", weight: { type: "density", kgPerM3: 500 },
    },
    ports: {
      root: port({ operator: "*", left: -0.5, right: length }),
      tip: port({ operator: "*", left: 0.5, right: length }),
    },
  });
  const sockets = blades === 4 ? ["right", "left", "front", "back"] : ["right", "left"];
  return Rotor.part({
    base: "bearing", body: A.frame({ axis: port(0) }),
    hub: { part: hub, at: A.ref("bearing", "axis"), demand: { mount: "centre" }, joinName: "spin" },
    members: Object.fromEntries(sockets.map((socket) => [socket, {
      part: blade, socket, demand: { mount: "root", maxSize: { x: 0.16 } },
      publish: { ports: { [socket]: "tip" } },
    }])),
    publish: { ports: { axle: A.ref("hub", "centre") } },
  });
}
