/**
 * Tell which bones the skin round the eyeballs follows, from bound skins in the store of the captures.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanEyeShares.ts <digest>...`
 * from packages/human. A digest names an archive under `node_modules/.cache/automovie/archive/skin`.
 * Distinguish the pocket from nearby external skin and the full support of the globe from its fade.
 */
import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import { readFileSync } from "node:fs";

import { conformHumanLid } from "../../eye-rig/conformHumanLid";
import { HUMAN_EYE_POCKET_OWNERS } from "../../skin-rig/HUMAN_EYE_POCKET_OWNERS";
import { HUMAN_SKIN_ARCHIVE_LIMIT } from "../../skin-rig/archive/HUMAN_SKIN_ARCHIVE_LIMIT";
import { decodeHumanSkin } from "../../skin-rig/archive/decodeHumanSkin";

function main(digests: readonly string[]): void {
  for (const digest of digests) {
    if (!/^[0-9a-f]{64}$/u.test(digest)) throw new Error("Expected a stored skin digest.");
    const bytes: Buffer = readFileSync(`node_modules/.cache/automovie/archive/skin/${digest}`);
    // The store names a file by the request, the file itself by its content.
    const { __metadata__: { identity } } = JSON.parse(bytes.toString("utf8", 8, 8 + Number(bytes.readBigUInt64LE(0)))) as { __metadata__: { identity: string } };
    const skin: IAutoMovieHumanPreparedSkin = decodeHumanSkin(bytes, identity, HUMAN_SKIN_ARCHIVE_LIMIT);
    if (skin.coordinates.length === 0) throw new Error("Reading the eye owners requires a skin with charts.");
    console.log(`${digest.slice(0, 8)} ${skin.revision}`);
    for (const { bone, mesh } of skin.eyeMeshes) tell(skin, bone, mesh.positions);
  }
}

/** Print the greatest and the mean share of each bone before one eyeball, by chart and clearance. */
function tell({ bodyMesh: { positions, skin }, coordinates, owners, restBones }: IAutoMovieHumanPreparedSkin, eye: string, globe: ArrayLike<number>): void {
  const { worldPosition: { x, y, z } } = restBones.find(({ bone }) => bone === eye)!;
  let radius: number = 0;
  for (let i: number = 0; i < globe.length; i += 3) radius = Math.max(radius, Math.sqrt(globe[i]! * globe[i]! + globe[i + 1]! * globe[i + 1]! + globe[i + 2]! * globe[i + 2]!));
  const { joints, boneIndices, weights } = skin!;
  const stride: number = weights.length / (positions.length / 3);
  const groups = Array.from({ length: 4 }, () => ({
    count: 0, most: new Map<string, number>(), sums: new Map<string, number>(),
  }));
  for (let v: number = 0; v < positions.length / 3; ++v) {
    const a: number = positions[3 * v]! - x;
    if (a < 0) continue;
    const b: number = positions[3 * v + 1]! - y;
    const c: number = positions[3 * v + 2]! - z;
    const support: number = conformHumanLid(Math.sqrt(a * a + b * b + c * c) - radius);
    if (support === 0) continue;
    const pocket: boolean = HUMAN_EYE_POCKET_OWNERS.has(owners[coordinates[3 * v]!]!);
    const group = groups[(pocket ? 0 : 2) + (support === 1 ? 0 : 1)]!;
    ++group.count;
    for (let k: number = stride * v; k < stride * (v + 1); ++k) {
      const name: string = joints[boneIndices[k]!]!;
      if (weights[k]! <= 0) continue;
      group.most.set(name, Math.max(group.most.get(name) ?? 0, weights[k]!));
      group.sums.set(name, (group.sums.get(name) ?? 0) + weights[k]!);
    }
  }
  for (const [i, { count, most, sums }] of groups.entries()) {
    const region: string = i < 2 ? "pocket" : "nearby skin";
    const band: string = i % 2 === 0 ? "full" : "fade";
    console.log(`  ${eye}, ${region}, ${band}, ${count} vertices: ${[...most].sort(([, a], [, b]) => b - a)
      .map(([name, share]) => `${name} ${share.toFixed(4)} (${(sums.get(name)! / count).toFixed(4)})`).join(", ")}`);
  }
}

main(process.argv.slice(2));
