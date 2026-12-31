import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeAxillaryCrutch } from "../../templates/props/AutoMovieArchetypeAxillaryCrutch";
import { AutoMovieArchetypeChessBoard } from "../../templates/props/AutoMovieArchetypeChessBoard";
import { AutoMovieArchetypeChessPiece } from "../../templates/props/AutoMovieArchetypeChessPiece";
import { AutoMovieArchetypeChoppingBlock } from "../../templates/props/AutoMovieArchetypeChoppingBlock";
import { AutoMovieArchetypeClipboard } from "../../templates/props/AutoMovieArchetypeClipboard";
import { AutoMovieArchetypeCrutch } from "../../templates/props/AutoMovieArchetypeCrutch";
import { AutoMovieArchetypeDie } from "../../templates/props/AutoMovieArchetypeDie";
import { AutoMovieArchetypeEasel } from "../../templates/props/AutoMovieArchetypeEasel";
import { AutoMovieArchetypeFireExtinguisher } from "../../templates/props/AutoMovieArchetypeFireExtinguisher";
import { AutoMovieArchetypeGamingChip } from "../../templates/props/AutoMovieArchetypeGamingChip";
import { AutoMovieArchetypeHoseLine } from "../../templates/props/AutoMovieArchetypeHoseLine";
import { AutoMovieArchetypeInfant } from "../../templates/props/AutoMovieArchetypeInfant";
import { AutoMovieArchetypeLipstick } from "../../templates/props/AutoMovieArchetypeLipstick";
import { AutoMovieArchetypeLongCane } from "../../templates/props/AutoMovieArchetypeLongCane";
import { AutoMovieArchetypeLure } from "../../templates/props/AutoMovieArchetypeLure";
import { AutoMovieArchetypeNecklace } from "../../templates/props/AutoMovieArchetypeNecklace";
import { AutoMovieArchetypePalette } from "../../templates/props/AutoMovieArchetypePalette";
import { AutoMovieArchetypePen } from "../../templates/props/AutoMovieArchetypePen";
import { AutoMovieArchetypePlayingCard } from "../../templates/props/AutoMovieArchetypePlayingCard";
import { AutoMovieArchetypeScenicParadeBanner } from "../../templates/props/AutoMovieArchetypeScenicParadeBanner";
import { AutoMovieArchetypeScenicStandard } from "../../templates/props/AutoMovieArchetypeScenicStandard";
import { AutoMovieArchetypeSnorkel } from "../../templates/props/AutoMovieArchetypeSnorkel";
import { AutoMovieArchetypeToothbrush } from "../../templates/props/AutoMovieArchetypeToothbrush";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

type Options = Parameters<Parameters<typeof assertDetailNear>[0]>[0];

const greatest = (points: readonly IAutoMovieVector3[], of: (point: IAutoMovieVector3) => number): number =>
  points.reduce((most, point) => Math.max(most, of(point)), -Infinity);
const round = ({ x, z }: IAutoMovieVector3): number => Math.hypot(x, z);

describe("hand props in high detail", (): void => {
  test("shapes walking aids for the floor and the hand", (): void => {
    const { mass: axillaryKg, ...axillary } = AutoMovieArchetypeAxillaryCrutch.REFERENCE;
    const shaft = assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeAxillaryCrutch.part({ ...axillary, length: 1.3, kg: axillaryKg }),
        { ...options },
      ),
      ["shaft", "handgrip", "pad"], 0.02,
    )("shaft");
    // The ferrule is half as wide again as the shaft, and the shaft keeps its own width above it.
    assert.ok(Math.abs(greatest(shaft, round) - 0.75 * axillary.diameter) <= 1e-9);
    assert.ok(Math.abs(greatest(shaft.filter(({ y }) => y > 0.1), round) - 0.5 * axillary.diameter) <= 1e-9);

    const crutch = AutoMovieArchetypeCrutch.REFERENCE;
    const cuff = assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeCrutch.part({ ...crutch, height: 0.9 }),
        { ...options },
      ),
      ["tip", "shaft", "handle", "cuff"], 0.012,
    )("cuff");
    const rise = greatest(cuff, ({ y }) => y) + greatest(cuff, ({ y }) => -y);
    assert.ok(rise > 2.5 * crutch.cuffSection, `the cuff's band is ${rise} high`);

    const { mass: caneKg, ...cane } = AutoMovieArchetypeLongCane.REFERENCE;
    const tip = assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeLongCane.part({ ...cane, kg: caneKg }),
        { ...options },
      ),
      ["shaft", "handle"], 0.007,
    )("shaft");
    assert.ok(Math.abs(greatest(tip, round) - 0.925 * cane.diameter) <= 1e-9);
  });

  test("cuts boards, cards and dice to their edges", (): void => {
    const { REFERENCE: { mass: boardKg, ...board }, part } = AutoMovieArchetypeChessBoard;
    for (const border of [0.006, 0.05]) {
      const points = assertDetailNear(
        (options: Options) => AutoMovieArchetypePart.use(
          part({ ...board, border, kg: boardKg }),
          { ...options },
        ),
        ["board"], border,
      );
      const height = greatest(points("board"), ({ y }) => y);
      const top = points("board").filter(({ y }) => y > height - 1e-9);
      // The moulding draws in by three fifths of the border and leaves every square its ground.
      const half = 4 * board.square + 0.4 * border;
      assert.ok(Math.abs(greatest(top, ({ x }) => x) - half) <= 1e-9);
    }
    const { mass: cardKg, ...card } = AutoMovieArchetypePlayingCard.REFERENCE;
    const corners = assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypePlayingCard.part({ ...card, kg: cardKg }),
        { ...options },
      ),
      ["card"], 0.002,
    )("card");
    const reach = greatest(corners, ({ x, z }) => x + z);
    const cut = (2 - Math.SQRT2) * 0.055 * 0.0635;
    assert.ok(Math.abs(reach - ((0.0635 + 0.0889) / 2 - cut)) <= 2e-4, `${reach}`);

    for (const side of [0.005, 0.05])
      assertDetailNear(
        (options: Options) => AutoMovieArchetypePart.use(
          AutoMovieArchetypeDie.part({ side, kg: 0.005 }),
          { ...options },
        ),
        ["cube"], 0.2 * side,
      );
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeClipboard.part({ model: "56055" }),
        { ...options },
      ),
      ["board", "clip"], 0.008, [{ clip: [0] }],
    );
    const { mass: easelKg, ...easel } = AutoMovieArchetypeEasel.REFERENCE;
    const canvas = assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeEasel.part({ ...easel, kg: easelKg }),
        { ...options },
      ),
      ["leg-1", "leg1", "crossbar", "ledge", "canvas"], 0.02,
    )("canvas");
    assert.ok(canvas.some(({ x, z }) => Math.abs(x) < 0.45 * easel.width && z > greatest(canvas, (p) => -p.z) * -1 + 1e-4));
  });

  test("turns chess pieces, chips and blocks", (): void => {
    const { REFERENCE, part } = AutoMovieArchetypeChessPiece;
    const drawn = {
      king: ["base", "body", "head", "cross"], knight: ["base", "body", "head"],
      rook: ["base", "body", "head"], pawn: ["base", "body"],
    } as const;
    for (const kind of ["king", "knight", "rook", "pawn"] as const) {
      const { mass: kg, ...ref } = REFERENCE[kind];
      const points = assertDetailNear(
        (options: Options) => AutoMovieArchetypePart.use(
          part({ ...ref, kind, kg }),
          { ...options },
        ),
        drawn[kind], 0.006,
      );
      // The collar stands over the neck below it.
      const body = points("body");
      const top = greatest(body, ({ y }) => y);
      const foot = -greatest(body, ({ y }) => -y);
      const near = (share: number, reach: number) =>
        greatest(body.filter(({ y }) => Math.abs((y - foot) / (top - foot) - share) <= reach), round);
      assert.ok(near(1, 0.12) > 1.05 * near(0.7, 0.2), kind);
    }
    const { mass: chipKg, ...chip } = AutoMovieArchetypeGamingChip.REFERENCE;
    const face = assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeGamingChip.part({ ...chip, kg: chipKg }),
        { ...options },
      ),
      ["chip"], 0.002,
    )("chip");
    const field = face.filter((point) => round(point) < 0.8 * chip.diameter / 2);
    assert.ok(Math.abs(greatest(face, ({ y }) => y) - greatest(field, ({ y }) => y) - 0.1 * chip.thickness) <= 1e-9);
    const { mass: blockKg, ...block } = AutoMovieArchetypeChoppingBlock.REFERENCE;
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeChoppingBlock.part({ ...block, kg: blockKg }),
        { ...options },
      ),
      ["round"], 0.03,
    );
  });

  test("fits a fire extinguisher of every size with its gauge, levers and horn", (): void => {
    for (const kind of ["lb2_5", "lb30"] as const)
      assertDetailNear(
        (options: Options) => AutoMovieArchetypePart.use(
          AutoMovieArchetypeFireExtinguisher.part({ kind }),
          { ...options },
        ),
        ["cylinder", "valve", "handle", "lever", "cheekLeft", "cheekRight", "horn"], 0.06, [{ lever: [5] }],
      );
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeHoseLine.part({}),
        { ...options },
      ),
      ["lead", "nozzle", "bailBar"], 0.03,
      [{ bail: [45] }],
    );
  });

  test("shows a pen's point, clip and button at both ends and the middle of its click", (): void => {
    const { mass: penKg, ...pen } = AutoMovieArchetypePen.REFERENCE;
    const point = { pointLength: 0.02, tipDiameter: 0.001, pinch: 0.03 };
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypePen.part({ ...pen, ...point, kg: penKg }),
        { ...options },
      ),
      ["barrel", "point"], 0.004,
    );
    const travel = 0.004;
    const points = assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypePen.part({
          ...pen, ...point, clickButton: { length: 0.008, diameter: 0.004, travel }, kg: penKg,
        }),
        { ...options },
      ),
      ["barrel", "point", "clickButton"], 0.004,
      [0, travel / 2, travel].map((pressed) => ({ clickButton: [pressed] })),
    );
    const nose = points("point");
    const tip = greatest(nose, ({ z }) => z);
    const wide = (from: number, to: number): number => 2 * greatest(
      nose.filter(({ z }) => z >= tip - from && z <= tip - to), ({ x }) => Math.abs(x));
    assert.ok(Math.abs(wide(1e-9, 0) - point.tipDiameter) <= 1e-9);
    // The refill stands out of the cone by a step.
    assert.ok(wide(0.23 * point.pointLength, 0.21 * point.pointLength) > 1.3 * wide(0.21 * point.pointLength, 0));
  });

  test("draws small care and worn things by their own outlines", (): void => {
    const { mass: lipstickKg, ...lipstick } = AutoMovieArchetypeLipstick.REFERENCE;
    const bullet = assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeLipstick.part({ ...lipstick, capLength: 0.03, kg: lipstickKg }),
        { ...options },
      ),
      ["base", "case", "cap", "capEnd", "bullet"], 0.01, [{ twist: [180] }],
    )("bullet");
    const width = greatest(bullet, ({ y }) => y) + greatest(bullet, ({ y }) => -y);
    assert.ok(Math.abs(width - lipstick.tipDiameter) <= 0.02 * lipstick.tipDiameter, `a bullet ${width} wide`);
    // The slanted face falls by three quarters of the bullet's width to its far side.
    const end = greatest(bullet, ({ z }) => z);
    const upper = bullet.find(({ z }) => z === end)!.y;
    const lower = greatest(bullet.filter(({ y }) => Math.abs(y - upper) >= 0.999 * lipstick.tipDiameter), ({ z }) => z);
    assert.ok(Math.abs(end - lower - 0.75 * lipstick.tipDiameter) <= 1e-4, `${end} and ${lower}`);

    const { mass: brushKg, ...brush } = AutoMovieArchetypeToothbrush.REFERENCE;
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeToothbrush.part({ ...brush, kg: brushKg }),
        { ...options },
      ),
      ["handle", "head"], 0.004,
    );
    const { mass: snorkelKg, ...snorkel } = AutoMovieArchetypeSnorkel.REFERENCE;
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeSnorkel.part({ ...snorkel, kg: snorkelKg }),
        { ...options },
      ),
      ["barrel", "mouthpiece", "drain"], 0.008,
    );
    const { mass: lureKg, ...lure } = AutoMovieArchetypeLure.REFERENCE;
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeLure.part({ ...lure, kg: lureKg }),
        { ...options },
      ),
      ["body", "lip", "frontHookPoint", "rearHookPoint"], 0.002,
    );
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeNecklace.part({ kind: "chain", length: 0.45, breadth: 0.14, disc: 0.015, kg: 0.01 }),
        { ...options },
      ),
      ["pendant", "claspBody"], 0.002,
    );
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypePalette.part({ kind: "palette" }),
        { ...options },
      ),
      ["board"], 0.12,
    );
    const { mass: infantKg, ...infant } = AutoMovieArchetypeInfant.REFERENCE;
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeInfant.part({ ...infant, kg: infantKg }),
        { ...options },
      ),
      ["bundle"], 0.03, [],
      // Wrapped cloth has no corners: it is broad in the middle and drawn in at the head and the foot.
      { bundle: ({ x, y, z }) => [-1, 1].flatMap((up) => [-1, 1].flatMap((side) => [
        [side * x, 0.5 * up * y, 0], [0, 0.5 * up * y, side * z],
        [0.66 * side * x, up * y, 0.62 * z], [0.66 * side * x, up * y, -0.62 * z],
      ] as const)) },
    );
  });

  test("shods and tops the poles of banners and standards", (): void => {
    const { mass: bannerKg, ...banner } = AutoMovieArchetypeScenicParadeBanner.REFERENCE;
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeScenicParadeBanner.part({ ...banner, kg: bannerKg }),
        { ...options },
      ),
      ["leftPole", "rightPole"], 0.01,
    );
    const { REFERENCE: { mass: standardKg, ...standard }, part } = AutoMovieArchetypeScenicStandard;
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        part({ ...standard, kind: "banner", kg: standardKg }),
        { ...options },
      ),
      ["shaft", "crossbar"], 0.01,
    );
    assertDetailNear(
      (options: Options) => AutoMovieArchetypePart.use(
        part({ ...standard, kind: "roundel", kg: standardKg }),
        { ...options },
      ),
      ["shaft", "panel"], 0.02,
    );
  });
});
