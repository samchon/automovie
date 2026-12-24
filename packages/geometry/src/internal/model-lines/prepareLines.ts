import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledModel,
  IAutoMovieCompiledModelPose,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareShortestArcTurn } from "../rotation/prepareShortestArcTurn";
import type { ILinePose } from "./ILinePose";
import type { IResolvedLine } from "./IResolvedLine";
import { drawLine } from "./drawLine";
import { measureLine } from "./measureLine";

export function prepareLines(
  lines: readonly IAutoMovieCompiledModel.ILine[],
  parts: IAutoMovieModelPart[],
  affordances: IAutoMovieAffordance[],
): (
  movePart: (part: IAutoMovieModelPart, index: number) => IAutoMovieModelPart,
  moveSite: (site: IAutoMovieAffordance) => IAutoMovieAffordance,
  workingSite?: (site: IAutoMovieAffordance) => IAutoMovieAffordance,
) => ILinePose {
  type Line = IAutoMovieCompiledModel.ILine;
  const drawings: Map<string, Line> = new Map();
  const grips: Map<string, Line> = new Map();
  const supports: Map<string, number> = new Map(
    parts.map((part, i) => [part.id, i]),
  );
  const sites: Map<string, number> = new Map(
    affordances.map((site, i) => [site.id, i]),
  );
  const turn: ReturnType<typeof prepareShortestArcTurn> = prepareShortestArcTurn(
    { x: 0, y: 1, z: 0 },
  );
  for (const line of lines) {
    if (!supports.has(line.id))
      throw new RangeError(`Missing line drawing ${line.id}`);
    drawings.set(line.id, line);
    for (const end of [line.from, line.to])
      if (end.overhang !== undefined) grips.set(end.affordance, line);
  }
  return (movePart, moveSite, workingSite): ILinePose => {
    const resolved: Map<string, IResolvedLine> = new Map();
    const carriers: IAutoMovieModelPart[] = [];
    const contacts: IAutoMovieAffordance[] = [];
    let drawing: IAutoMovieModelPart[] | undefined;
    let frames: IAutoMovieAffordance[] | undefined;
    return {
      get parts(): IAutoMovieModelPart[] {
        drawing ??= parts.map((
          part: IAutoMovieModelPart,
          i: number,
        ): IAutoMovieModelPart => {
          const line: Line | undefined = drawings.get(part.id);
          return line ? drawLine(part, line, read(line), turn) : carrier(i);
        });
        return drawing;
      },
      get affordances(): IAutoMovieAffordance[] {
        frames ??= affordances.map((
          site: IAutoMovieAffordance,
          i: number,
        ): IAutoMovieAffordance => {
          const line: Line | undefined = grips.get(site.id);
          // A line fastened to a joint uses its base. The working frame
          // exposed to the hand also travels relative to that base.
          const raw: IAutoMovieAffordance = workingSite && site.parts ? workingSite(site) : contact(i);
          return line ? { ...raw, frame: read(line).frames.get(site.id)! } : raw;
        });
        return frames;
      },
      span(line: Line): IAutoMovieCompiledModelPose.ILine {
        return read(line).span;
      },
    };

    // A span may be requested before either table. Only its carriers move.
    function read(line: Line): IResolvedLine {
      const known: IResolvedLine | undefined = resolved.get(line.id);
      if (known) return known;
      const value: IResolvedLine = measureLine(
        line,
        (id: string): IAutoMovieTransform | null | undefined => {
          const index: number | undefined = supports.get(id);
          return index === undefined ? undefined : carrier(index).transform;
        },
        (id: string): IAutoMovieTransform | undefined => {
          const index: number | undefined = sites.get(id);
          return index === undefined ? undefined : contact(index).frame;
        },
      );
      resolved.set(line.id, value);
      return value;
    }

    function carrier(index: number): IAutoMovieModelPart {
      carriers[index] ??= movePart(parts[index]!, index);
      return carriers[index];
    }

    function contact(index: number): IAutoMovieAffordance {
      contacts[index] ??= moveSite(affordances[index]!);
      return contacts[index];
    }
  };
}
