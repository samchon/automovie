import { nclose } from "@automovie/config";
import type { IAutoMovieAffordance, IAutoMovieCompilerRequest } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { clockSources } from "./clockSources";
import { prepareClockFacts } from "./prepareClockFacts";

test("a worn carrier publishes the opening and seat of the blade staged in it, never its unread frame", () => {
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const frame = { position: { x: 9, y: 0, z: 0 }, rotation };
  function site(id: string, y: number): IAutoMovieAffordance {
    return { id, kind: "socket", extent: null,
      frame: { translation: { x: 0, y, z: 0 }, rotation, scale: { x: 1, y: 1, z: 1 } } };
  }
  const models: Record<string, IAutoMovieAffordance[]> = {
    scabbard: [site("mouth", 0.75)], sword: [site("tip", 0.5), site("handle", -0.125)],
  };
  const request = { model: {
    product: ({ id }: { id: string }) => ({ success: true, value: models[id]! }),
  } } as unknown as IAutoMovieCompilerRequest;
  const model = (id: string) => ({ target: "model" as const, id, scope: [] });
  const seat = { type: "socket", carrier: "case", blade: "blade", mouth: "mouth", tip: "tip",
    handle: "handle", clearance: 0.25 } as const;
  const none = { held: undefined, worn: undefined, mounted: undefined, mate: undefined };
  const row = { frame, allSites: false, fixed: false, travels: undefined };
  const sources: ReturnType<typeof clockSources> = {
    people: [], hinges: [], catches: [], animals: [], forces: undefined, props: [
      { ...row, id: "case", model: model("scabbard"), sites: ["mouth", "sheathEntry", "sheathSeat", "sheathSlide"],
        targets: ["sheathEntry", "sheathSeat"], sheath: { seat, blade: model("sword") },
        hold: { ...none, worn: { subject: "a", bone: "hips", anchor: "mouth",
          offset: { position: { x: 0, y: 1, z: 0 }, rotation } } } },
      { ...row, id: "blade", model: model("sword"), sites: ["handle"], targets: [undefined, "handle"], sheath: undefined,
        hold: { ...none, mate: seat } },
    ],
  };
  const facts = prepareClockFacts(request, sources);
  assert.ok(facts.success);
  assert.equal(facts.value.targets, undefined);
  const [carrier, blade] = facts.value.attachments!;
  assert.deepEqual(carrier!.hold, { type: "worn", subject: "a", bone: "hips",
    frame: { position: { x: 0, y: 0.25, z: 0 }, rotation } });
  const at = (id: string) => carrier!.sites.find((item) => item.id === id)!;
  assert.ok(nclose(at("sheathEntry").frame.position.y - at("sheathSeat").frame.position.y, 0.75));
  assert.deepEqual(["sheathEntry", "sheathSeat", "sheathSlide"].map((id) => at(id).rides),
    [undefined, undefined, "sheathSlider"]);
  assert.deepEqual(blade!.hold, { type: "mounted", prop: "case", site: "mouth",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } } });
});
