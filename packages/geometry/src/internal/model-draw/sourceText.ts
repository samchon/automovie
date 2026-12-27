import type { IAutoMovieModelSource } from "@automovie/interface";

/** A source in one line of a finding: its title and what is read there, or its reason. */
export function sourceText(source: string | IAutoMovieModelSource): string {
  if (typeof source === "string") return source;
  switch (source.type) {
    case "web":
      return withReading(source.title, source.reads);
    case "document":
      return withReading(`${source.title}, ${source.place}`, source.reads);
    case "estimate":
      return `an estimate: ${source.reason}`;
    case "several":
      return withReading(
        source.sources.map(sourceText).join("; "),
        source.reads,
      );
  }
}

function withReading(name: string, reads: string | undefined): string {
  return reads === undefined ? name : `${name}: ${reads}`;
}
