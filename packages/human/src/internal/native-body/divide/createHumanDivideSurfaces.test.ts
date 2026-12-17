import { describe, expect, it } from "vitest";

import type { IHumanDivide } from "./IHumanDivide";
import type { IHumanDivideReachParams } from "./IHumanDivideReachParams";
import { createHumanDivideSurfaces } from "./createHumanDivideSurfaces";
import { humanDivideOutside } from "./humanDivideOutside";

function createSyntheticDivideInput(): IHumanDivide.IInput {
  function stubPort(
    part: string,
    centre: IHumanDivide.V,
    end: IHumanDivide.V,
  ): IHumanDivide.ILandmarked {
    return {
      part,
      centre,
      reach: 25,
      path: [centre, end],
      tube: 12,
      side: (p: IHumanDivide.V): number => p[0] - centre[0],
    };
  }
  return {
    parts: {
      trunk: "trunk",
      arm: "arm",
      hand: "hand",
      leg: "leg",
      twin: "leg.mirror",
    },
    armscye: stubPort("arm", [0, 1400, 180], [0, 1100, 180]),
    mammary: stubPort("breast", [90, 1250, 90], [140, 1250, 90]),
    ear: stubPort("ear", [0, 1580, 75], [0, 1580, 95]),
    thumb: stubPort("thumb", [30, 800, 210], [60, 770, 220]),
    wrist: [0, 860, 200],
    fingers: [
      { part: "finger.a", first: [10, 780, 190], second: [10, 740, 190] },
      { part: "finger.b", first: [10, 780, 205], second: [10, 740, 205] },
      { part: "finger.c", first: [10, 780, 220], second: [10, 740, 220] },
    ],
    toes: [
      { part: "toe.a", first: [120, 20, 60], second: [150, 20, 60] },
      { part: "toe.b", first: [120, 20, 80], second: [150, 20, 80] },
    ],
    sole: [0, 1, 0],
    ends: {
      wrist: { point: [0, 860, 200], normal: [0, -1, 0] },
      hand: { point: [10, 780, 205], normal: [0, -1, 0] },
      foot: { point: [120, 20, 70], normal: [1, 0, 0] },
    },
    hip: [0, 900, 100],
    foot: 800,
  };
}

describe("createHumanDivideSurfaces", () => {
  it("applies injected reach radii and computes oriented half-spaces for every partition", () => {
    const reaches: IHumanDivideReachParams = {
      rowMm: 52,
      webMm: 26,
      hipMm: 185,
      crotchMm: 115,
    };
    const surfaces: IHumanDivide.ISurface[] =
      createHumanDivideSurfaces(createSyntheticDivideInput(), reaches);
    const byName: Map<string, IHumanDivide.ISurface> = new Map(
      surfaces.map(
        (
          s: IHumanDivide.ISurface,
        ): [string, IHumanDivide.ISurface] => [s.name, s],
      ),
    );

    expect(byName.get("wrist")?.reach).toBe(52);
    expect(byName.get("heads.hand")?.reach).toBe(52);
    expect(byName.get("heads.foot")?.reach).toBe(52);
    expect(byName.get("web.finger.a.finger.b")?.reach).toBe(26);
    expect(byName.get("web.toe.a.toe.b")?.reach).toBe(26);
    expect(byName.get("hip")?.reach).toBe(185);
    expect(byName.get("crotch")?.reach).toBe(115);

    // Hip plane is horizontal at y = (900 + 800) / 2 = 850 with downward normal [0, -1, 0].
    const hip: IHumanDivide.ISurface = byName.get("hip")!;
    expect(hip.side([0, 850, 100])).toBeCloseTo(0, 12);
    expect(hip.side([0, 800, 100])).toBeCloseTo(50, 12);
    expect(hip.side([0, 900, 100])).toBeCloseTo(-50, 12);

    // Crotch plane is the midsagittal plane z = 0 pointing toward +z.
    const crotch: IHumanDivide.ISurface = byName.get("crotch")!;
    expect(crotch.side([0, 800, 0])).toBeCloseTo(0, 12);
    expect(crotch.side([0, 800, 15])).toBeCloseTo(15, 12);
    expect(crotch.side([0, 800, -15])).toBeCloseTo(-15, 12);

    // Web plane between adjacent fingers points strictly from finger.a toward finger.b.
    const web: IHumanDivide.ISurface = byName.get(
      "web.finger.a.finger.b",
    )!;
    expect(web.side([10, 780, 190])).toBeLessThan(0);
    expect(web.side([10, 780, 205])).toBeGreaterThan(0);

    // Landmarked armscye accepts points inside its ray-extended tube past the path end.
    const armscye: IHumanDivide.ISurface = byName.get("armscye")!;
    expect(armscye.within?.([0, 950, 180])).toBe(true);
    expect(armscye.within?.([0, 950, 230])).toBe(false);
  });

  it("assigns opposite signs inside a cut and gives the near side sole ownership beyond it", () => {
    const [cut]: IHumanDivide.ISurface[] = createHumanDivideSurfaces(
      createSyntheticDivideInput(),
      { rowMm: 50, webMm: 25, hipMm: 150, crotchMm: 100 },
    );
    const near = humanDivideOutside([cut!], "trunk");
    const far = humanDivideOutside([cut!], "arm");
    const other = humanDivideOutside([cut!], "hand");
    const inside: IHumanDivide.V = [10, 1400, 180];
    const outside: IHumanDivide.V = [80, 1400, 180];
    expect(near(inside)).toBeGreaterThan(0);
    expect(far(inside)).toBeLessThan(0);
    expect(near(outside)).toBe(-Infinity);
    expect(far(outside)).toBe(Infinity);
    expect(other(inside)).toBe(-Infinity);
  });

  it("refuses non-positive reach radii and zero-length plane normals", () => {
    const input: IHumanDivide.IInput = createSyntheticDivideInput();
    expect((): IHumanDivide.ISurface[] =>
      createHumanDivideSurfaces(input, {
        rowMm: 0,
        webMm: 20,
        hipMm: 150,
        crotchMm: 100,
      }),
    ).toThrow();
    expect((): IHumanDivide.ISurface[] =>
      createHumanDivideSurfaces(
        {
          ...input,
          ends: {
            ...input.ends,
            wrist: { point: [0, 860, 200], normal: [0, 0, 0] },
          },
        },
        { rowMm: 50, webMm: 25, hipMm: 150, crotchMm: 100 },
      ),
    ).toThrow();
  });
});
