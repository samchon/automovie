import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { stockCourtBall } from "../../../../../tooling/test-runner/src/support/motions/stockCourtBall";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { holdsCourtBall } from "./holdsCourtBall";

test("reads entry possession of a portable court ball from the held hands", async () => {
  const body = await humanFixtureBody("m-average");
  const ball = stockCourtBall();
  for (const held of [false, true])
    assert.equal(
      holdsCourtBall(
        motionActionContext(
          body,
          {},
          { props: [ball], holds: held ? { right: ball.subject } : {} },
        ),
        ball.subject,
      ),
      held,
    );
});

test("never holds a fixed sphere, even from a holding hand", async () => {
  const body = await humanFixtureBody("m-average");
  const ball = stockCourtBall();
  assert.equal(
    holdsCourtBall(
      motionActionContext(
        body,
        {},
        { props: [{ ...ball, fixed: true }], holds: { right: ball.subject } },
      ),
      ball.subject,
    ),
    false,
  );
});
