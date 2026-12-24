import type { AutoMovieExport } from "../../../export";
import { TIMELINE_WRITER } from "./TIMELINE_WRITER";
import { createGltfWriter } from "./createGltfWriter";

/** The formats that hold a scene or model. */
const SCENE_WRITERS: readonly AutoMovieExport.IWriter[] = [
  createGltfWriter("glb"),
  createGltfWriter("gltf"),
];

/**
 * List the writers that read what a module exports, the one it asks for first: its own,
 * then the format its request names.
 */
export function listExportWriters(
  module: AutoMovieExport.IModule,
): readonly AutoMovieExport.IWriter[] {
  const { exportRequest, exportSource, exportTimeline, exportWriter: own }: AutoMovieExport.IModule = module;
  if (exportTimeline !== undefined && exportSource !== undefined)
    throw new Error("Export exportTimeline and exportSource from separate modules.");
  const scene: boolean = typeof exportSource?.acquire === "function";
  if (exportTimeline === undefined && !scene && own === undefined)
    throw new Error("The module must export exportSource with an acquire method, exportTimeline or exportWriter.");
  const asked: string | undefined = exportRequest?.target.format;
  const common: AutoMovieExport.IWriter[] = [
    ...(exportTimeline === undefined ? [] : [TIMELINE_WRITER]),
    ...(scene ? SCENE_WRITERS : []),
  ].sort(
    (a: AutoMovieExport.IWriter, b: AutoMovieExport.IWriter): number =>
      Number(b.format === asked) - Number(a.format === asked),
  );
  return own === undefined
    ? common
    : [
        own,
        ...common.filter(({ format }: AutoMovieExport.IWriter): boolean => format !== own.format),
      ];
}
