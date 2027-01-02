import type { AutoMovieArchetypeScenicStandard } from "../../../../templates/props/AutoMovieArchetypeScenicStandard";
import { kindsOf } from "../authored-measures/kindsOf";

export const SCENIC_STANDARD_KINDS: readonly AutoMovieArchetypeScenicStandard.Kind[] = kindsOf<AutoMovieArchetypeScenicStandard.Kind>({
  banner: true,
  roundel: true,
});
