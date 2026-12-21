import {
  AutoMovieGeometryViewOutline,
  AutoMovieGeometryViewOutlineRead,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { F_SMALL } from "../../test/people/F_SMALL";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";
import { M_LARGE } from "../../test/people/M_LARGE";

for (const [name, person] of Object.entries({ F_SMALL, F_AVERAGE, M_AVERAGE, M_LARGE }))
  test(`${name} medial thigh guides stay on their side between profile rows`, () => {
    const sources = humanBodyLawPrepareSources(person.params).limbSources();
    for (const side of ["left", "right"] as const) {
      const leg = sources.leg(side).leg.current().part;
      assert.ok(leg);
      const guide = side === "left" ? leg.side.positive : leg.side.negative;
      const curve = AutoMovieGeometryViewOutline.create(guide, {
        bottom: leg.stations[0]!,
        top: leg.stations.at(-1)!,
      });
      assert.ok(curve.success);
      const first = guide.knots.findIndex((knot) => knot.site === "thigh");
      const last = guide.knots.findIndex((knot) => knot.site === "lowerThigh");
      assert.ok(first >= 0 && last > first);
      for (let i = first; i < last; ++i) {
        const a = guide.knots[i]!.station;
        const b = guide.knots[i + 1]!.station;
        for (const share of [0.25, 0.5, 0.75]) {
          const s = a + share * (b - a);
          const at = AutoMovieGeometryViewOutlineRead.at(curve.value, s);
          assert.ok(at.success);
          const frame = leg.axis.at(s);
          const z = frame.origin[2] + at.value.value * frame.v[2];
          assert.ok(side === "left" ? z > 0 : z < 0, `${side} at ${s} mm, z=${z} mm`);
        }
      }
    }
  });
