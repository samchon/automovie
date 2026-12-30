import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeChessBoard } from "../../models/props/equipment/AutoMovieArchetypeChessBoard";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { CHESS_BOARD_COLORS } from "./CHESS_BOARD_COLORS";
import { CHESS_BOARD_COURSES } from "./CHESS_BOARD_COURSES";
import { CHESS_BOARD_FILES } from "./CHESS_BOARD_FILES";

/**
 * A square wooden board resting on its underside, its 64 squares inside a
 * uniform border with `a1` at the `+X`, `-Z` corner, at the left hand
 * of a White who faces `+Z`.
 */
export function createChessBoardArchetype(
  params: AutoMovieArchetypeChessBoard.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeChessBoard.Affordance,
  Dimension
> {
  const { square, border, thickness, mass } = params;
  const colors = { ...CHESS_BOARD_COLORS, ...params.colors };
  const side = { dimension: "side" } as const;
  const field = quantity<Dimension>("square");
  /** The middle of the square of the first file that stands on this rank, from 0. */
  const rank = (index: number) => ({
    part: "board",
    align: { x: "max", y: "max", z: "min" },
    offset: {
      x: sum<Dimension>(scaled(-1, quantity("border")), scaled(-0.5, field)),
      z: sum<Dimension>(quantity("border"), scaled(sum<never>(index, 0.5), field)),
    },
  } as const);
  /** Where a file runs beside the first one. */
  const beside = (index: number) => ({
    part: null,
    offset: { x: scaled<Dimension>(scaled<never>(-1, index), field) },
  });
  const course = { type: "line", along: "z", align: "min" } as const;
  return {
    type: "model", location: params.location,
    id: params.id ?? "chessBoard",
    name: "chessboard",
    draw: {
      family: "chessBoard",
      fixed: { square, border, thickness, mass },
      laws: {
        side: { operator: "+", left: { operator: "*", left: 8, right: { dimension: "square" } }, right: { operator: "*", left: 2, right: { dimension: "border" } } },
      },
      limits: {
        square: authoredLimit("m", "The squares have a size."),
        border: authoredLimit("m", "Measured border of this specimen."),
        thickness: authoredLimit("m", "Measured thickness of this specimen."),
        mass: authoredLimit("kg", "Measured mass of this specimen."),
      },
      units: { square: "m", side: "m", border: "m", thickness: "m", mass: "kg" },
    },
    parts: [
      {
        id: "board",
        shape: { type: "box", width: side, height: { dimension: "thickness" }, depth: side },
        color: colors.light,
      },
      ...CHESS_BOARD_FILES.map((
        file,
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
        id: `dark-${file}`,
        shape: { type: "sheet", outline: rectangleOutline<Dimension>(field, field) },
        color: colors.dark,
      })),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "board", align: { y: "min" } },
      },
      ...CHESS_BOARD_FILES.map((file, index) => ({
        parent: { ...beside(index), turn: { x: -90 } },
        child: { part: `dark-${file}` },
      })),
    ],
    repeats: [
      // The first square of the first file is dark, and dark squares touch dark ones by
      // their corners only.
      ...CHESS_BOARD_COURSES.map(({ from, first, files }) => ({
        parts: files.map((file) => `dark-${file}`),
        at: rank(from),
        course,
        count: 4,
        spacing: scaled<Dimension>(2, field),
        first,
        step: 2,
        separator: "",
      })),
      {
        at: rank(0),
        course,
        count: 8,
        spacing: field,
        first: 1,
        sites: touching(CHESS_BOARD_FILES.map((file, index) => ({ id: file, at: beside(index) }))),
      },
    ],
    sites: touching([
      {
        id: "top",
        at: { part: "board", align: { y: "max" } },
        materialPart: "board",
        width: side,
        depth: side,
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}

type Dimension = AutoMovieArchetypeChessBoard.Dimension;
