import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import type { IAutoMovieArchetypeProps } from "../../core/IAutoMovieArchetypeProps";
import { type Reader, prepare } from "./ArchetypeShapes";

/** Prepare reusable collision shapes for a physical model. */
export function prepareArchetypeShapeReader(
  props: Pick<
    IAutoMovieArchetypeProps<string, string, AutoMovieArchetypeMass.IProperties | null>,
    "properties" | "parts" | "cells"
  >,
  readShapes: Reader | undefined,
): Reader | undefined {
  return props.properties === null
    ? undefined
    : (readShapes ?? prepare(props.parts, props.cells));
}
