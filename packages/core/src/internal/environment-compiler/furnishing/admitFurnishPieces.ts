import type {
  IAutoMovieDependencyError,
  IAutoMovieDependencyPlan,
  IAutoMovieEnvironmentFreeSpace,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentRelation,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareDependencyPlan } from "../../dependency/prepareDependencyPlan";
import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentModel } from "../IEnvironmentModel";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import { describeEnvironmentId } from "../describeEnvironmentId";
import type { IFurnishPiece } from "./IFurnishPiece";
import type { IFurnishSet } from "./IFurnishSet";
import type { IFurnishSite } from "./IFurnishSite";
import { readFurnishSite } from "./readFurnishSite";

/**
 * Read the models of pieces that name each other, and check all that no room
 * changes.
 *
 * @param stated The pieces.
 * @param path Where the content states them, such as `rows.desk.pieces`.
 * @param allowed The relations that place a piece here.
 * @param context Reads the models and takes the findings.
 * @returns The pieces with an order to place them in, or null when one is
 *   refused.
 */
export function admitFurnishPieces(
  stated: readonly IAutoMovieEnvironmentPiece[],
  path: string,
  allowed: readonly IAutoMovieEnvironmentRelation["type"][],
  context: IEnvironmentDraftContext,
): IFurnishSet | null {
  let refused: boolean = false;
  const report = (finding: IEnvironmentFinding): void => {
    refused = true;
    context.report(finding);
  };
  const models: (IEnvironmentModel | null)[] = stated.map(
    (piece): IEnvironmentModel | null =>
      context.model(piece.model, `${path}.${piece.id}.model`),
  );
  const slots: Map<string, number> = new Map();
  for (const [at, { id }] of stated.entries())
    if (!slots.has(id)) slots.set(id, at);

  const needs: number[][] = stated.map((piece, at): number[] => {
    const axis: string = `${path}.${piece.id}`;
    const { id, relation } = piece;
    const bad: string | null =
      slots.get(id) === at
        ? describeEnvironmentId(id)
        : `two pieces are named "${id}"`;
    if (bad !== null)
      report({
        kind: "parameter",
        axis,
        value: id,
        reason: bad,
        fix: "give each piece a name of its own without a slash",
      });
    if (models[at] !== null && models[at]!.bounds === null)
      report({
        kind: "parameter",
        axis: `${axis}.model`,
        value: id,
        reason: "the model has no measured box to place it by",
        fix: "give an imported model its proxy parts",
      });
    admitFree(piece.clear ?? [], `${axis}.clear`, report);
    if (!allowed.includes(relation.type)) {
      report({
        kind: "parameter",
        axis: `${axis}.relation`,
        value: relation.type,
        reason: `the relation "${relation.type}" places no piece of a group`,
        fix: "relate it to the group or to another piece of it",
        feasible: { kind: "alternatives", values: [...allowed] },
      });
      return [];
    }
    admitNumbers(relation, `${axis}.relation`, report);
    if (relation.type === "beside" && relation.across !== undefined) {
      const across: number | undefined = slots.get(relation.across);
      if (across === undefined || across === at)
        report({
          kind: "parameter",
          axis: `${axis}.relation.across`,
          value: relation.across,
          reason: `no other piece is named "${relation.across}"`,
          fix: "name one of the listed pieces",
          feasible: {
            kind: "alternatives",
            values: stated
              .filter((other): boolean => other.id !== id)
              .map((other): string => other.id),
          },
        });
    }
    if (!("piece" in relation)) return [];
    const host: number | undefined = slots.get(relation.piece);
    const beside: boolean =
      relation.type !== "next" ||
      host === undefined ||
      ["wall", "next"].includes(stated[host]!.relation.type);
    if (host !== undefined && beside) return [host];
    report({
      kind: "parameter",
      axis: `${axis}.relation.piece`,
      value: relation.piece,
      reason: beside
        ? `no piece is named "${relation.piece}"`
        : `"${relation.piece}" stands against no wall`,
      fix: "name one of the listed pieces",
      feasible: {
        kind: "alternatives",
        values: stated
          .filter(
            (other): boolean =>
              other.id !== id &&
              (relation.type !== "next" ||
                ["wall", "next"].includes(other.relation.type)),
          )
          .map((other): string => other.id),
      },
    });
    return [];
  });
  const plan: IAutoMovieResult<
    IAutoMovieDependencyPlan,
    IAutoMovieDependencyError,
    null
  > = prepareDependencyPlan(needs, "declaration");
  if (!plan.success) {
    for (const { witness } of plan.errors) {
      const circle: string[] = witness.map((at): string => stated[at]!.id);
      report({
        kind: "parameter",
        axis: `${path}.${circle[0]!}.relation.piece`,
        value: circle,
        reason: `these wait for each other: ${circle.join(" stands by ")}`,
        fix: "place one of them without naming the others",
      });
    }
    return null;
  }
  const order: IAutoMovieResult<
    readonly number[],
    IAutoMovieDependencyError,
    null
  > = plan.value.select(stated.map((_, at): number => at));
  if (!order.success) throw new Error("A prepared piece is not in its own plan");

  const pieces: (IFurnishPiece | null)[] = stated.map(
    (piece, at): IFurnishPiece | null => {
      const { relation } = piece;
      const read: IEnvironmentModel | null = models[at]!;
      const axis: string = `${path}.${piece.id}`;
      const host: IEnvironmentModel | null =
        relation.type === "on" && needs[at]!.length !== 0
          ? models[needs[at]![0]!]!
          : null;
      const site: IFurnishSite | null =
        relation.type === "on" && host !== null
          ? readFurnishSite(host.model, relation, `${axis}.relation`, report)
          : null;
      if (read === null || read.bounds === null) return null;
      const { model, bounds } = read;
      const between: IEnvironmentModel | null =
        relation.type === "beside" && relation.across !== undefined
          ? (models[slots.get(relation.across) ?? at] ?? null)
          : null;
      return {
        stated: piece,
        path: axis,
        model,
        bounds,
        box: {
          minX: bounds.min.x,
          maxX: bounds.max.x,
          minZ: bounds.min.z,
          maxZ: bounds.max.z,
        },
        site,
        across:
          between === null || between.bounds === null
            ? 0
            : between.bounds.max.z - between.bounds.min.z,
      };
    },
  );
  if (refused || !pieces.every((piece) => piece !== null)) return null;
  return { pieces, order: order.value.map((at): IFurnishPiece => pieces[at]!) };
}

function admitNumbers(
  relation: IAutoMovieEnvironmentRelation,
  path: string,
  report: (finding: IEnvironmentFinding) => void,
): void {
  const numbers: Record<string, readonly [number | undefined, number | null]> =
    {};
  if ("elevation" in relation) numbers.elevation = [relation.elevation, 0];
  if ("gap" in relation)
    numbers.gap = [relation.gap, relation.type === "wall" ? 0 : null];
  if ("heading" in relation) numbers.heading = [relation.heading, null];
  if ("along" in relation)
    numbers["along.offset"] = [relation.along?.offset, null];
  if ("at" in relation) {
    numbers["at.x"] = [relation.at?.x, null];
    numbers["at.z"] = [relation.at?.z, null];
  }
  for (const [name, [value, minimum]] of Object.entries(numbers))
    if (value !== undefined)
      admitEnvironmentNumber(
        `${path}.${name}`,
        value,
        { minimum, maximum: null, unit: name === "heading" ? "deg" : "m" },
        report,
      );
}

function admitFree(
  spaces: readonly IAutoMovieEnvironmentFreeSpace[],
  path: string,
  report: (finding: IEnvironmentFinding) => void,
): void {
  const names: Set<string> = new Set();
  for (const { name, depth, width, minimumWidth, along } of spaces) {
    const axis: string = `${path}.${name}`;
    const bad: string | null = names.has(name)
      ? `two free spaces are named "${name}"`
      : describeEnvironmentId(name);
    names.add(name);
    if (bad !== null)
      report({
        kind: "parameter",
        axis,
        value: name,
        reason: bad,
        fix: "give each free space of the piece a name of its own",
      });
    if (width !== undefined && minimumWidth !== undefined)
      report({
        kind: "parameter",
        axis: `${axis}.minimumWidth`,
        value: minimumWidth,
        reason: "it states both a width and a least width",
        fix: "state one of them",
      });
    for (const [label, value] of [
      ["depth", depth],
      ["width", width],
      ["minimumWidth", minimumWidth],
    ] as const)
      if (value !== undefined)
        admitEnvironmentNumber(
          `${axis}.${label}`,
          value,
          { minimum: 0, maximum: null, unit: "m", open: "minimum" },
          report,
        );
    if (along?.offset !== undefined)
      admitEnvironmentNumber(
        `${axis}.along.offset`,
        along.offset,
        { minimum: null, maximum: null, unit: "m" },
        report,
      );
  }
}
