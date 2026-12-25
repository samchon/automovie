import type { AutoMovieExport } from "@automovie/exchange";

/** Take the named format of a module, or the one it asks for. */
export function selectExportWriter(
  writers: readonly AutoMovieExport.IWriter[],
  format: string | undefined,
): AutoMovieExport.IWriter {
  const selected: AutoMovieExport.IWriter | undefined =
    format === undefined
      ? writers[0]
      : writers.find(
          (writer: AutoMovieExport.IWriter): boolean => writer.format === format,
        );
  if (selected === undefined)
    throw new Error(
      `The module cannot be written as ${JSON.stringify(format)}. Select one with --format: ${writers
        .map((writer: AutoMovieExport.IWriter): string => `${writer.format} (${writer.suffixes.join(", ")})`)
        .join(", ")}.`,
    );
  return selected;
}
