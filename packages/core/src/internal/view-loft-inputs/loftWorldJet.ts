import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftWorldJetLocal,
  IAutoMovieLoftWorldJetWorld,
} from "@automovie/interface";

import { worldTotalProduct } from "./worldTotalProduct";
import { worldTotalSum } from "./worldTotalSum";

export function loftWorldJet(
  local: IAutoMovieLoftWorldJetLocal,
  f: number[][],
): IAutoMovieLoftWorldJetWorld {
  const f0: number[] = f[0]!;
  const f1: number[] = f[1]!;
  const f2: number[] = f[2]!;
  const lp0: number = local.p[0];
  const lp1: number = local.p[1];
  const ls0: number = local.s[0];
  const ls1: number = local.s[1];
  const lt0: number = local.t[0];
  const lt1: number = local.t[1];
  const lss0: number = local.ss[0];
  const lss1: number = local.ss[1];
  const lst0: number = local.st[0];
  const lst1: number = local.st[1];
  const ltt0: number = local.tt[0];
  const ltt1: number = local.tt[1];
  const p: AutoMovieVector3Tuple = [0, 0, 0];
  const ds: AutoMovieVector3Tuple = [0, 0, 0];
  const dt: AutoMovieVector3Tuple = [0, 0, 0];
  const dss: AutoMovieVector3Tuple = [0, 0, 0];
  const dst: AutoMovieVector3Tuple = [0, 0, 0];
  const dtt: AutoMovieVector3Tuple = [0, 0, 0];
  for (let k: number = 0; k < 3; k++) {
    const u0: number = f0[3 + k]!;
    const u1: number = f1[3 + k]!;
    const u2: number = f2[3 + k]!;
    const w0: number = f0[6 + k]!;
    const w1: number = f1[6 + k]!;
    const w2: number = f2[6 + k]!;
    p[k] = worldTotalSum(
      f0[k]!,
      worldTotalProduct(u0, lp0),
      worldTotalProduct(w0, lp1),
    );
    ds[k] = worldTotalSum(
      f1[k]!,
      worldTotalProduct(u0, ls0),
      worldTotalProduct(u1, lp0),
      worldTotalProduct(w0, ls1),
      worldTotalProduct(w1, lp1),
    );
    dt[k] = worldTotalSum(
      worldTotalProduct(u0, lt0),
      worldTotalProduct(w0, lt1),
    );
    dss[k] = worldTotalSum(
      f2[k]!,
      worldTotalProduct(u0, lss0),
      worldTotalProduct(worldTotalProduct(2, u1), ls0),
      worldTotalProduct(u2, lp0),
      worldTotalProduct(w0, lss1),
      worldTotalProduct(worldTotalProduct(2, w1), ls1),
      worldTotalProduct(w2, lp1),
    );
    dst[k] = worldTotalSum(
      worldTotalProduct(u0, lst0),
      worldTotalProduct(u1, lt0),
      worldTotalProduct(w0, lst1),
      worldTotalProduct(w1, lt1),
    );
    dtt[k] = worldTotalSum(
      worldTotalProduct(u0, ltt0),
      worldTotalProduct(w0, ltt1),
    );
  }
  const out: IAutoMovieLoftWorldJetWorld = {
    p,
    s: ds,
    t: dt,
    ss: dss,
    st: dst,
    tt: dtt,
  };
  return out;
}
