import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import type { IAutoMovieArchetypeProps } from "../../core/IAutoMovieArchetypeProps";
import type { ArchetypeShapesReader } from "./ArchetypeShapesReader";
import { prepareArchetypeShapes } from "./prepareArchetypeShapes";

/** Prepare reusable collision shapes for a physical model. */
export function prepareArchetypeShapeReader(
  props: Pick<
    IAutoMovieArchetypeProps<string, string, AutoMovieArchetypeMass.IProperties | null>,
    "properties" | "parts" | "cells"
  >,
  readShapes: ArchetypeShapesReader | undefined,
): ArchetypeShapesReader | undefined {
  return props.properties === null
    ? undefined
    : (readShapes ?? prepareArchetypeShapes(props.parts, props.cells));
}
