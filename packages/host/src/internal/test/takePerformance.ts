import type { IAutoMovieCompilerLocation, IAutoMovieMotionPerformance, IAutoMovieRigidTransform } from "@automovie/interface";

/** A single held transform with a known extent on the film clock. */
export function takePerformance(seconds: number): IAutoMovieMotionPerformance {
  const location: IAutoMovieCompilerLocation = { file: "input.mjs", line: 1, column: 1 };
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  return {
    type: "performance", id: "trial", location,
    performers: [{
      id: "ball", location,
      source: {
        type: "spawn", frame,
        subject: {
          type: "model", id: "sphere", name: "Ball", location,
          draw: { family: "ball", units: {} },
          parts: [{ id: "root", shape: { type: "sphere", radius: 0.1 } }],
          physics: { mass: 1, material: "rubber" },
        },
      },
      actions: [{
        id: "rest", location, bindings: [],
        program: {
          type: "program", id: "hold", location,
          parameters: [
            { type: "seconds", name: "start", clock: "local", default: 0 },
            { type: "seconds", name: "end", clock: "local", default: seconds },
          ],
          commands: [{
            id: "pose", location, type: "hold", start: "start", end: "end",
            constant: {
              type: "transform", value: frame,
              channel: {
                type: "transform", entity: "ball", name: "root",
                fromFrame: "ball", toFrame: "world",
              },
            },
          }],
          outputs: ["pose"],
        },
      }],
    }],
  };
}
