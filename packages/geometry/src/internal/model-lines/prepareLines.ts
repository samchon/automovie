import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMovieModelSpanSample,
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
  affordances: IAutoMovieModelPlace[],
  paths?: Readonly<Record<string, readonly (string | number)[]>>,
): (
  movePart: (part: IAutoMovieModelPart, index: number) => IAutoMovieModelPart,
  moveSite: (site: IAutoMovieModelPlace) => IAutoMovieModelPlace,
  workingSite?: (site: IAutoMovieModelPlace) => IAutoMovieModelPlace,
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
    // Assembly reports duplicate grips and keeps the first line's frame.
    for (const end of [line.from, line.to])
      if (end.overhang !== undefined && !grips.has(end.affordance))
        grips.set(end.affordance, line);
  }
  return (movePart, moveSite, workingSite): ILinePose => {
    const resolved: Map<string, IResolvedLine> = new Map();
    const carriers: IAutoMovieModelPart[] = [];
    const contacts: IAutoMovieModelPlace[] = [];
    let drawing: IAutoMovieModelPart[] | undefined;
    let frames: IAutoMovieModelPlace[] | undefined;
    const drawn: IAutoMovieModelPart[] = [];
    const working: IAutoMovieModelPlace[] = [];
    return {
      part: draw,
      site: orient,
      ...(paths && { warnings }),
      get parts(): IAutoMovieModelPart[] {
        drawing ??= parts.map((_, i) => draw(i));
        return drawing;
      },
      get affordances(): IAutoMovieModelPlace[] {
        frames ??= affordances.map((_, i) => orient(i));
        return frames;
      },
      span(line: Line): IAutoMovieModelSpanSample.ILine {
        return read(line).span;
      },
    };

    function draw(i: number): IAutoMovieModelPart {
      const part: IAutoMovieModelPart = parts[i]!;
      const line: Line | undefined = drawings.get(part.id);
      if (!line) return carrier(i);
      drawn[i] ??= drawLine(part, line, read(line), turn);
      return drawn[i];
    }

    function orient(i: number): IAutoMovieModelPlace {
      const known: IAutoMovieModelPlace | undefined = working[i];
      if (known) return known;
      const site: IAutoMovieModelPlace = affordances[i]!;
      const line: Line | undefined = grips.get(site.id);
      // A line fastened to a joint uses its base. The working frame
      // exposed to the hand also travels relative to that base.
      const raw: IAutoMovieModelPlace = workingSite && site.parts
        ? workingSite(site)
        : contact(i);
      const value: IAutoMovieModelPlace = line
        ? { ...raw, frame: read(line).frames.get(site.id)! }
        : raw;
      working[i] = value;
      return value;
    }

    function warnings(
      id?: string,
      site?: boolean,
    ): NonNullable<IResolvedLine["warnings"]> {
      if (id === undefined)
        return lines.flatMap((line) => Object.hasOwn(paths!, line.id) ? (read(line).warnings ?? []) : []);
      const line: Line | undefined = (site ? grips : drawings).get(id);
      return (line &&
        Object.hasOwn(paths!, line.id) &&
        read(line).warnings) ||
        [];
    }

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
        false,
        paths && Object.hasOwn(paths, line.id) ? paths[line.id] : undefined,
      );
      resolved.set(line.id, value);
      return value;
    }

    function carrier(index: number): IAutoMovieModelPart {
      carriers[index] ??= movePart(parts[index]!, index);
      return carriers[index];
    }

    function contact(index: number): IAutoMovieModelPlace {
      contacts[index] ??= moveSite(affordances[index]!);
      return contacts[index];
    }
  };
}
