import type { IAutoMovieModelSource } from "@automovie/interface";

/** A source in one line of a finding: its title and what is read there, or its reason. */
export function sourceText(source: string | IAutoMovieModelSource): string {
  if (typeof source === "string") return source.trim() ? source : "";
  switch (source.type) {
    case "web":
      return source.title.trim() ? withReading(source.title, source.reads) : "";
    case "document":
      return source.title.trim() && source.place.trim()
        ? withReading(`${source.title}, ${source.place}`, source.reads)
        : "";
    case "estimate":
      return source.reason.trim() ? `an estimate: ${source.reason}` : "";
    case "several": {
      const names: string[] = source.sources.map(sourceText);
      return names.every(Boolean) ? withReading(names.join("; "), source.reads) : "";
    }
  }
}

function withReading(name: string, reads: string | undefined): string {
  return reads === undefined ? name : `${name}: ${reads}`;
}
