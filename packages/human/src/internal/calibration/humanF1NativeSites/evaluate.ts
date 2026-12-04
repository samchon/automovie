import { AutoMovieEngineConstructionPortCurve, AutoMovieEngineLoftRelief, AutoMovieEngineLoftViewFullSource, AutoMovieEngineLoftViewRead, AutoMovieEngineLoftViewSource, AutoMovieEngineViewChain } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionPortLoop, IAutoMovieHumanConicLoft, IAutoMovieLoftRelief, IAutoMovieLoftViewFullSource, IAutoMovieViewAxis, IAutoMovieViewChain } from "@automovie/interface";
import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "../../../generation/AutoMovieHumanConicSection";
import "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";
import { HUMAN_F1_HEAD_SITE_MM, HUMAN_F1_NECK_SITE_MM, HUMAN_F1_PIT_SAMPLE_STEP_MM, HUMAN_F1_SITE_ENDS, HUMAN_F1_SITE_GIRTH_PHASES, HUMAN_F1_SITE_SAMPLE_STEP_MM, HUMAN_F1_SITE_SEGMENTS } from "../AutoMovieHumanF1NativeSitesData";
import type { AutoMovieHumanF1NativeSites } from "../../../generation/AutoMovieHumanF1NativeSites";

import type { ISite } from "./ISite";
import type { ISites } from "./ISites";
import type { IInput } from "./IInput";
import { runs } from "./runs";
import { windows } from "./windows";

type IDigitSite = AutoMovieHumanF1NativeSites.IDigitSite;

export function evaluate(input: IInput): ISites {
  const { trunk, arm, hand, leg, breast } = input.body;
  function point(name: string): AutoMovieVector3Tuple {
    return input.point(name);
  }

  // The trunk path is straight: a point's station is its projection on the path from its first centre.
  const trunkAxis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(
    trunk,
  );
  const trunkLength: number = AutoMovieHumanPathRuns.length(trunk.centres);
  const foot0: AutoMovieVector3Tuple = [
    ...trunkAxis.at(0).origin,
  ] as AutoMovieVector3Tuple;
  const tangent: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
    AutoMovieHumanSegmentFrame.sub(
      [...trunkAxis.at(trunkLength).origin] as AutoMovieVector3Tuple,
      foot0,
    ),
  );
  function trunkStation(p: AutoMovieVector3Tuple): number {
    return AutoMovieHumanSegmentFrame.dot(
      AutoMovieHumanSegmentFrame.sub(p, foot0),
      tangent,
    );
  }
  const paths: ISites["runs"] = runs(input);
  const trunkRuns: number[] = paths.trunk;
  const armRuns: number[] = paths.arm;
  const legRuns: number[] = paths.leg;
  const armAxis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(arm);
  const handAxis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(
    hand,
  );
  const legAxis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(leg);
  function site(family: ISite["family"], station: number, definition: string, basis: ISite["basis"]): ISite {
    const ends: number[] = paths[family];
    const names: readonly string[] = HUMAN_F1_SITE_ENDS[family];
    const { run, tau } = AutoMovieHumanPathRuns.place(station, ends);
    return {
      family,
      station,
      definition,
      basis,
      run: { from: names[run]!, to: names[run + 1]!, index: run, tau },
      segment: HUMAN_F1_SITE_SEGMENTS[family][run]!,
    };
  }

  // ISO 8559-1 5.3.13 hip level, the buttocks' greatest posterior projection: the largest bare posterior reach of the trunk's side
  // outline from its first knot up to midway between the hip centres' midpoint and suprasternale (above it the back's kyphosis and
  // scapulae project farther, outside the pelvis). The bare wall excludes the `trunk.low` net, as the calipers it locates do.
  const trunkSource: ReturnType<typeof AutoMovieEngineLoftViewSource.create> = AutoMovieEngineLoftViewSource.create(
    AutoMovieHumanConicLoft.source(trunk),
  );
  if (trunkSource === null || trunkSource.source === null) throw new Error("native sites need the trunk's bare source");
  const bare = trunkSource.source;
  // Null where the bare source has no section at the station.
  function posterior(s: number): number | null {
    const values: ReturnType<typeof AutoMovieEngineLoftViewRead.values> =
      AutoMovieEngineLoftViewRead.values(bare, s);
    return !values.success ? null : values.value.extents[2]!;
  }
  const hip: number = AutoMovieHumanPathRuns.extreme(
    posterior,
    trunk.knots[0]!,
    (trunkRuns[1]! + trunkRuns[2]!) / 2,
    HUMAN_F1_SITE_SAMPLE_STEP_MM,
    1,
  );

  // ANSUR II omphalion, the centre of the navel: the pit of the `trunk.navel` net, the net that draws the umbilicus. The net is its own
  // mirror image about its middle phase (the median line), so the pit lies on that phase, at the station where the net's height is
  // largest in magnitude. The window's middle is not the navel: the net also carries the skin above and below the pit.
  const navel: IAutoMovieLoftRelief | undefined = (trunk.reliefs ?? []).find(
    (relief: IAutoMovieLoftRelief): boolean => relief.name === "trunk.navel",
  );
  if (navel === undefined) throw new Error("native sites need the trunk's navel net");
  const median: number = navel.phases.start + AutoMovieEngineLoftRelief.width(navel) / 2;
  const omphalion: number = AutoMovieHumanPathRuns.extreme(
    (s: number): number =>
      Math.abs(AutoMovieEngineLoftRelief.height(navel, s, median)[0]),
    navel.stations.start,
    navel.stations.end,
    HUMAN_F1_PIT_SAMPLE_STEP_MM,
    1,
  );

  // ISO 8559-1 5.3.8 under bust level, "directly below breast": the lowest trunk station of the stored side's mammary landmark loop.
  const loop: IAutoMovieConstructionPortLoop | undefined = input.roots.breast[0];
  if (loop?.shape === undefined) throw new Error("native sites need the mammary loop's column controls");
  const underbust: number = Math.min(
    ...AutoMovieEngineConstructionPortCurve.chart(loop, loop.shape.length).addresses.map(([s]: [number, number]): number => s),
  );

  // ISO 8559-1 5.3.4 bust point level, the bust's most anterior point (on the bare breast, not in a bra): the breast source's
  // farthest-forward point over 65 stations by 128 phases, on the trunk path.
  const breastReader: IAutoMovieLoftViewFullSource.IReader = AutoMovieEngineLoftViewFullSource.create(
    AutoMovieHumanConicLoft.source(breast),
  );
  let apex: AutoMovieVector3Tuple | null = null;
  for (let i: number = 0; i <= 64; ++i) {
    const s: number = breastReader.domain[0] + ((breastReader.domain[1] - breastReader.domain[0]) * i) / 64;
    const at = breastReader.pointAt(s);
    for (let k: number = 0; k < 128; ++k) {
      const p: readonly number[] = at((2 * Math.PI * k) / 128);
      if (apex === null || p[0]! > apex[0]) apex = [p[0]!, p[1]!, p[2]!];
    }
  }
  const bust: number = trunkStation(apex!);

  // The limbs: ANSUR II and ISO 8559-1 girth sites by their landmarks (the limb law's `sites`).
  // Each reader yields null where the family's section is faulted.
  function girth(family: IAutoMovieHumanConicLoft.IFamily): ((s: number) => number | null) {
    const read: (s: number) => number[] = AutoMovieHumanConicLoft.reader(
      family,
    );
    return (s: number): number | null => {
      const section: IAutoMovieViewChain.ISection = AutoMovieHumanConicSection.chain(
        read(s),
        family.layout,
      );
      if (section.fault !== null) return null;
      let total: number = 0;
      let previous: [number, number] | null = null;
      let first: [number, number] | null = null;
      for (let j: number = 0; j < HUMAN_F1_SITE_GIRTH_PHASES; ++j) {
        const phi: number = (2 * Math.PI * j) / HUMAN_F1_SITE_GIRTH_PHASES;
        const r: number = AutoMovieEngineViewChain.radius(section, phi);
        const q: [number, number] = [r * Math.cos(phi), r * Math.sin(phi)];
        if (previous !== null) total += Math.hypot(q[0] - previous[0], q[1] - previous[1]);
        first ??= q;
        previous = q;
      }
      return total + Math.hypot(first![0] - previous![0], first![1] - previous![1]);
    };
  }
  const armLength: number = armRuns.at(-1)!;
  const handLength: number = paths.hand.at(-1)!;
  const legLength: number = legRuns.at(-1)!;
  const armGirth: (s: number) => number | null = girth(arm);
  const legGirth: (s: number) => number | null = girth(leg);
  const crotchHeight: number = trunkAxis.at(trunk.knots[0]!).origin[1]!;
  let thigh: number = 0;
  while (thigh < legRuns[1]! && legAxis.at(thigh).origin[1]! > crotchHeight) thigh += 0.25;

  // A digit's site: ISO 7250-1 takes a finger's breadth at a named joint (the proximal one between the proximal and the middle
  // phalanx), so the site is the station of the digit's path at its second centre, the first joint along it past its root. A digit's
  // first knot, where the caliper stood before, is where its fitted skin begins: no joint, and inside the palm's or the foot's envelope
  // once a digit's family starts at its root joint.
  function digit(family: IAutoMovieHumanConicLoft.IFamily, what: string): IDigitSite {
    return ({
    family: family.name,
    station: AutoMovieHumanPathRuns.joints(family.centres, family.halves)[1]!,
    definition: what,
  });
  }

  return {
    runs: paths,
    windows: windows(input),
    digits: {
      finger: digit(
        input.digits.finger,
        "ISO 7250-1 finger breadth, proximal: across the joint between the proximal and the middle phalanx, the station of the finger's path at that joint's centre",
      ),
      toe: digit(
        input.digits.toe,
        "toe breadth across its interphalangeal joint (no ISO or ANSUR II measure names a toe's breadth): the station of the toe's path at that joint's centre",
      ),
    },
    wall: {
      hip: site(
        "trunk",
        hip,
        "ISO 8559-1 5.3.13 hip level: the buttocks' greatest posterior projection, the largest bare posterior reach of the trunk's side outline below midway from the hip centres' midpoint to suprasternale",
        "definition",
      ),
      omphalion: site(
        "trunk",
        omphalion,
        "ANSUR II omphalion: the centre of the navel, the pit of the `trunk.navel` net on the median line",
        "definition",
      ),
      underbust: site(
        "trunk",
        underbust,
        "ISO 8559-1 5.3.8 under bust level, directly below the breast: the lowest trunk station of the mammary landmark loop",
        "definition",
      ),
      bust: site(
        "trunk",
        bust,
        "ISO 8559-1 5.3.4 bust point level: the bare breast's most anterior point",
        "definition",
      ),
      neck: site(
        "trunk",
        HUMAN_F1_NECK_SITE_MM,
        "ISO 8559-1 5.3.2 neck girth just below the thyroid cartilage: unreadable on f1's skin; f1's authored neck-skin station, carried in the suprasternale-to-bitragion run",
        "provisional",
      ),
      head: site(
        "trunk",
        HUMAN_F1_HEAD_SITE_MM,
        "the head's own sections: no published measure; f1's authored head knot, 9 mm above the bitragion midpoint, carried in the bitragion-to-crown run",
        "provisional",
      ),
    },
    arm: {
      upperArm: site(
        "arm",
        AutoMovieHumanPathRuns.nearest(
          armAxis,
          armLength,
          AutoMovieHumanSegmentFrame.mid(point("upperarm"), point("lowerarm")),
        ),
        "ISO 8559-1 upper arm girth at mid upper arm, midway between the acromion and the olecranon (ISAK mid-acromiale-radiale); the shoulder and elbow joint centres stand in for the acromion and olecranon",
        "definition",
      ),
      elbow: site(
        "arm",
        AutoMovieHumanPathRuns.nearest(armAxis, armLength, point("lowerarm")),
        "elbow girth at the elbow joint centre, the epicondyles' level (ISO 7250-1 elbow breadth's landmarks)",
        "definition",
      ),
      forearm: site(
        "arm",
        AutoMovieHumanPathRuns.extreme(
          armGirth,
          armRuns[2]!,
          (armRuns[2]! + armRuns[3]!) / 2,
          HUMAN_F1_SITE_SAMPLE_STEP_MM,
          1,
        ),
        "ISO 8559-1 forearm girth, the forearm's maximum relaxed girth: the largest wall girth in the forearm run's proximal half",
        "definition",
      ),
      wrist: site(
        "hand",
        AutoMovieHumanPathRuns.nearest(
          handAxis,
          handLength,
          AutoMovieHumanSegmentFrame.mid(
            point("styloidRadial"),
            point("styloidUlnar"),
          ),
        ),
        "ANSUR II wrist circumference over stylion: the station nearest the radial and ulnar styloids' midpoint",
        "definition",
      ),
    },
    leg: {
      thigh: site(
        "leg",
        thigh,
        "ANSUR II thigh circumference at the gluteal furrow, perpendicular to the thigh: the furrow does not show on f1, so the crotch's height (the trunk's first knot) stands in for it",
        "definition",
      ),
      knee: site(
        "leg",
        AutoMovieHumanPathRuns.nearest(legAxis, legLength, point("calf")),
        "knee girth at the knee joint centre, the femoral epicondyles' level (ISO 8559-1 5.3.22 takes the patella's centre)",
        "definition",
      ),
      calf: site(
        "leg",
        AutoMovieHumanPathRuns.extreme(
          legGirth,
          legRuns[1]!,
          legRuns[2]!,
          HUMAN_F1_SITE_SAMPLE_STEP_MM,
          1,
        ),
        "ISO 8559-1 5.3.24 and ANSUR II calf circumference: the widest girth of the shank run",
        "definition",
      ),
      ankle: site(
        "leg",
        AutoMovieHumanPathRuns.extreme(
          legGirth,
          (legRuns[1]! + legRuns[2]!) / 2,
          legRuns[2]!,
          HUMAN_F1_SITE_SAMPLE_STEP_MM,
          -1,
        ),
        "ANSUR II ankle circumference, the minimum: the least girth of the shank run's distal half",
        "definition",
      ),
    },
    extremities: {
      hand: site(
        "hand",
        AutoMovieHumanPathRuns.nearest(
          handAxis,
          handLength,
          AutoMovieHumanSegmentFrame.mid(point("index1"), point("pinky1")),
        ),
        "ISO 7250-1 6.3.3 hand breadth at the metacarpals and ANSUR hand circumference at metacarpale: the station nearest the second and fifth metacarpal heads' midpoint",
        "definition",
      ),
      foot: site(
        "leg",
        AutoMovieHumanPathRuns.nearest(legAxis, legLength, point("footBall")),
        "ANSUR II ball of foot circumference over the first and fifth metatarsal heads: the station nearest the ball-of-foot datum",
        "definition",
      ),
    },
  };
}
