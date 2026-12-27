import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartCopy,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeKeyBank } from "../../models/music/AutoMovieArchetypeKeyBank";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { partPort } from "./partPort";

/**
 * Declare a keyed repeated bank of control keys on one bed, plus optional independent pedals.
 */
export function declareKeyBankPart(
  params: AutoMovieArchetypeKeyBank.IBankParams,
): IAutoMoviePartAssembly {
  const bedPorts: Record<string, IAutoMoviePartPort> = {
    base: partPort([0, 0, 0], "base"),
  };
  const copies: IAutoMoviePartCopy[] = [];
  const joins: Record<string, IAutoMoviePartFixed> = {};
  const controls: Record<string, IAutoMoviePartRef> = {};
  const sites: Record<string, IAutoMoviePartRef> = {};

  for (const entry of params.keys) {
    const slotPort: string = `slot:${entry.key}`;
    bedPorts[slotPort] = partPort(
      [entry.x, entry.y ?? 0, entry.z ?? 0],
      "support",
      PART_FRAMES.IDENTITY,
    );
    // Structural copies omit copy.frame and are placed solely by their explicit join.
    copies.push({
      key: entry.key,
      ...(entry.detail !== undefined ? { detail: entry.detail } : {}),
      ...(entry.seed !== undefined ? { seed: entry.seed } : {}),
      ...(entry.values !== undefined ? { values: entry.values } : {}),
    });
    joins[`key:${entry.key}`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("bed", slotPort),
      AutoMovieArchetypePart.ref("keys", "base", entry.key),
    );
    controls[entry.key] = AutoMovieArchetypePart.ref("keys", "press", entry.key);
    sites[entry.key] = AutoMovieArchetypePart.ref("keys", "face", entry.key);
  }

  for (const pedal of params.pedals ?? []) {
    const mountPort: string = `pedalMount:${pedal.name}`;
    bedPorts[mountPort] = partPort(
      [pedal.x, pedal.y, pedal.z],
      "support",
      PART_FRAMES.IDENTITY,
    );
  }

  const uses: Record<string, IAutoMoviePartUse> = {
    bed: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(bedPorts, {
        keybed: {
          frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY },
          surface: {
            type: "rectangle",
            width: params.bedWidth,
            depth: params.bedDepth,
          },
        },
      }),
    ),
    keys: AutoMovieArchetypePart.repeat(asPartUse(params.keyPart), copies),
  };

  sites["keybed"] = AutoMovieArchetypePart.ref("bed", "keybed");

  for (const pedal of params.pedals ?? []) {
    const mountPort: string = `pedalMount:${pedal.name}`;
    uses[pedal.name] = asPartUse(pedal.part);
    joins[`pedal:${pedal.name}`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("bed", mountPort),
      AutoMovieArchetypePart.ref(pedal.name, "base"),
    );
    controls[pedal.name] = AutoMovieArchetypePart.ref(pedal.name, "depress");
    sites[pedal.name] = AutoMovieArchetypePart.ref(pedal.name, "push");
  }

  return AutoMovieArchetypePart.assemble({
    base: "bed",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("bed", "base"),
    },
    controls,
    sites,
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
