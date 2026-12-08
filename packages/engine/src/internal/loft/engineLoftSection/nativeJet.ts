import type {
  IAutoMovieLoftSectionConnectSpanMixed,
  IAutoMovieLoftSectionJet,
} from "@automovie/interface";

import { read } from "../engineLoftSectionBoundary/read";
import { jet } from "../engineLoftSectionNative/jet";
import { jets } from "../engineLoftViewRead/jets";
import { admitted } from "./admitted";

/** Read a mixed span's native law jets at a station. */
export function nativeJet(
  span: IAutoMovieLoftSectionConnectSpanMixed,
  station: number,
): (phi: number) => IAutoMovieLoftSectionJet {
  return jet(
    admitted(
      span.native.kind === "view"
        ? jets(span.native, station)
        : read(span.native, station),
    ),
  );
}
