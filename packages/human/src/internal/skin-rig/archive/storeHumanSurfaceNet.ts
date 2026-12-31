import type { IHumanSurfaceNet } from "../../profile-loft/IHumanSurfaceNet";

/** Store connector paths in creation order without one archive block per edge. */
export function storeHumanSurfaceNet(net: IHumanSurfaceNet): {
  rims: IHumanSurfaceNet["rims"];
  cuts?: IHumanSurfaceNet["cuts"];
  paths: Int32Array;
} {
  let count = 0;
  for (const path of net.splits) count += 1 + path.length;
  const paths = new Int32Array(count);
  let at = 0;
  for (const path of net.splits) {
    paths[at++] = path.length;
    paths.set(path, at);
    at += path.length;
  }
  return { rims: net.rims, paths, ...(net.cuts && { cuts: net.cuts }) };
}
