import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * A field gun's priming wire, read; its weight is read only for the garrison
 * wire.
 */
export const TOOL_PRIMING_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "1862 Ordnance Manual, p. 134",
  address: "https://archive.org/details/ordnancemanualfo00unitrich",
  reads: '"Priming-wire; iron wire 0.175 inch diameter, formed with a ring 2 inches diameter at the head, and pointed; length of stem, for siege and garrison guns, 14 inches; length for field-guns, 8 inches. Weight 0.08 lb. for garrison guns."',
};
