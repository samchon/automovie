import type { IAutoMovieMotionDefinition } from "@automovie/interface";

export function program(id: string, name?: string, line: number = 1): IAutoMovieMotionDefinition {
  return {
    type: "program", id, location: { file: id + ".ts", line, column: 1 },
    ...(name !== undefined && { name }), parameters: [], commands: [], outputs: [],
  };
}
