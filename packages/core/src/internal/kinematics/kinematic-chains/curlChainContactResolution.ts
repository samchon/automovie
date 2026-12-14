import { ROM_TOLERANCE } from "../../joint-rom/ROM_TOLERANCE";

export function curlChainContactResolution(
  reach: number,
  lever: number,
): number {
  return (ROM_TOLERANCE * reach) / lever;
}
