# Exchange a carton across a counter

<!-- @reference `AutoMovieMotionHumanHandling.putDownPlaying`, `AutoMovieMotionHumanHandling.pickUp`, `AutoMovieMotionHumanPerformance` and `AutoMovieArchetypeBox.create`. -->

Choose this recipe to pass a carton via a counter. A deliberate hold precedes the set-down. The receiving hand waits for the carton to rest, lifts it and carries it into the next stand.

## Set up the source

Use this multi-export example as a self-contained exercise. For production reuse, split it by [responsibility](../../development/source-layout.md#files).

Copy [the sample](ordinary-prop-exchange.ts) to `src/composition/films/ordinary-prop-exchange.ts`. In a workspace, copy it from the workspace root into the production. Record the resolved SDK versions from the lockfile used for this run.

Export the production's `IAutoMovieHumanParameters` as `person.params` and mass in kilograms as `person.mass` from `src/composition/films/exchange-person.ts`. Use the same body for both performers on this first pass. Recheck reach and support if the body, counter or facing changes.

Save this adapter as `src/composition/films/ordinary-prop-exchange-case.ts`.

```ts
import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import { AutoMovieMotionHumanBody, AutoMovieMotionHumanObject } from "@automovie/motions";
import { AutoMovieRenderHumanPolygon, AutoMovieRenderSceneLayout } from "@automovie/render";
import * as THREE from "three";

import { person } from "./exchange-person";
import { counterMark, exchangeFilm, prepareExchange, transferWitness } from "./ordinary-prop-exchange";

const canonical = AutoMovieHumanCanonicalBody.prepare(person.params, {
  id: "prop-exchange-body",
  mass: person.mass,
});
const body = AutoMovieMotionHumanBody.create(canonical.skeleton, canonical.profile, canonical.anthropometry);
const box = AutoMovieArchetypeBox.create({
  id: "carton", width: 0.43, height: 0.33, depth: 0.36, sideHandles: true,
});
if (!box.success) throw new Error("Cannot build the exchange carton", { cause: box.errors });
const cartonModel = box.value;
const carton = AutoMovieMotionHumanObject.prop("carton", cartonModel, {
  at: { x: 0, y: 0.8, z: 0.45 }, yaw: 0,
});
export const prepare = () => prepareExchange({ body, carton });
export const witness = () => transferWitness(prepare());

export const film = exchangeFilm(prepare, async (performance) => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x263547);
  const camera = new THREE.PerspectiveCamera(38, 1280 / 720, 0.1, 20);
  camera.position.set(2.65, 1.65, 1.5);
  camera.lookAt(counterMark.x, 1.0, counterMark.z);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x526479, 2));
  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.06, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x5f7784 }),
  );
  counter.name = "counter";
  counter.position.set(counterMark.x, counterMark.y - 0.03, counterMark.z);
  scene.add(counter);
  const display = AutoMovieHumanCanonicalBody.prepareDisplay(canonical);
  const neutral = AutoMovieHumanCanonicalBody.display(canonical);
  const paths: Record<string, string> = {};
  const actors = performance.performers.map(({ subject }) => {
    const pose = performance.pose(subject);
    const figure = AutoMovieRenderHumanPolygon.createFigure({
      evaluate: () => neutral,
      profile: canonical.profile,
    });
    const root = new THREE.Group();
    root.name = `actor.${subject}`;
    root.matrixAutoUpdate = false;
    root.matrix.fromArray([...AutoMovieHumanCanonicalBody.REFLECTION]);
    root.add(figure.object);
    paths[subject] = root.name;
    scene.add(root);
    return { pose, figure };
  });
  const model = AutoMovieRenderSceneLayout.buildModel(cartonModel);
  model.object.name = "prop.carton";
  scene.add(model.object);
  const cartonAt = performance.prop("carton");
  return {
    scene,
    camera,
    humanPerformance: () => ({ performance, paths }),
    seek(seconds: number): void {
      for (const { figure, pose } of actors) {
        const current = pose(seconds);
        figure.place({ posed: display.posed(current), compression: current.compression });
      }
      const { position, rotation } = cartonAt(seconds);
      model.object.position.set(position.x, position.y, position.z);
      model.object.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
      scene.updateMatrixWorld(true);
    },
    dispose(): void {
      for (const { figure } of actors) figure.dispose();
      model.object.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        for (const material of [object.material].flat()) material.dispose();
      });
      counter.geometry.dispose();
      counter.material.dispose();
      scene.clear();
    },
  };
});
```

Add `film` under `"ordinary-prop-exchange"` in the existing film registry. Keep `src/subjects.ts` as the view, capture and render entry.

## Check the first witness

Add the exchange target to `src/executable/check.ts`. For a new file, use the following definition. In a workspace production use `../../../pnpm-lock.yaml`. Include any other measured input file outside the loaded graph.

```ts
import { prepare } from "../composition/films/ordinary-prop-exchange-case";
import { exchangeChecks } from "../composition/films/ordinary-prop-exchange";

export default [exchangeChecks(prepare, ["pnpm-lock.yaml"])];
```

```powershell
pnpm exec automovie check --subject ordinary-prop-exchange --only receiver-lift --run
pnpm exec automovie check --subject ordinary-prop-exchange --require passage
```

Use the adapter's `witness()` for the placed, released, closed, lifted and join seconds. The check reads the giver's left-hand release and the receiver's left-hand grip on the same carton. Its value is the lift from the witnessed rest height. Keep the criterion open if an occurrence is absent or cut away.

For a binding refusal, point `source` to an existing module outside the loaded graph. For an input refusal, declare `src` as an input. Run each fault separately and restore the definition after recording the result. A receipt for the earlier definition cannot satisfy the changed check. [Production checks](../../production/checks.md)

## Inspect the delivery camera

Run [motion preflight](refusals.md#motion-preflight). Capture through the lift with `widen: false` in `prepareExchange`. Restore `widen: true` and capture again across `join` into the following stand. Set `<end>` in film seconds for each window. Refresh the check after source changes. Use the capture records for the actual native frames and camera.

```powershell
pnpm exec automovie capture --module src/subjects.ts --subject ordinary-prop-exchange --from 0 --to <end> --rate 30 --views film
```

Keep the camera and participant and prop identities across both windows. Check the carton's counter rest, the receiving grip and its entry into the next stand. Review the quiet lead-in at speed before deciding if the pause reads as deliberate.

After capturing the transfer, try `passage: "withdraw"` to retain the carton with the giver during the hold. Try `passage: "receiver-unavailable"` to play the giver's lead-in and set-down with no decisive receiving witness. Record the usable interval and keep transfer pending. Run `prepareIndependentSetup(body)` separately and read the invalid `hold` parameter in its failed result's `errors`. Restore the transfer and rerun its checks before review.

Label people who only show layout. Include a new participant if they change reach, custody or visibility and recheck the affected window. For a camera comparison, frame the lift while letting the counter or an actor hide the set-down. The lift check can still pass. Ask the viewer what caused the transfer before disclosing the intended reading.

## Record the cut

Use the existing [acceptance record](../../review/delivery-review.md#acceptance-record) for the planned interval, exact source, film view, participants, observed frames and open findings. A partial capture can support the recorded frames of the passage. Give the independent reviewer the complete candidate and record their first 1× reading of the action, intent and consequence.

Render with the same registry. After viewing, set `$reviewer`, `$reading` and `$decision` from the viewer's record. Use `accepted` or `needs-repair`.

~~~powershell
pnpm exec automovie render --module src/subjects.ts --subject ordinary-prop-exchange --out media/automovie/ordinary-prop-exchange
pnpm exec automovie review --file media/automovie/ordinary-prop-exchange/film.mp4 --from 0 --to 8 --viewed playback --reviewer $reviewer --note $reading --decision $decision --out docs/acceptance/ordinary-prop-exchange/playback
pnpm exec automovie check --subject ordinary-prop-exchange --require delivery
~~~

Keep delivery pending while viewing or a material repair is open.

Record installed versions, commands and media. Before any playback claim, verify the example with the installed build in both a standalone production and a workspace production. [Capture cadence](../../visual-debugging/capture.md#times)
