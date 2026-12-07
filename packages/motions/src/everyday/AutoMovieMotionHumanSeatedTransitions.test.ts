import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionHumanSit,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanSeatedTransitions,
} from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";

/**
 * Verify the seating rows' clocks, support transfers and cuts.
 *
 * Scenarios:
 *
 * 1. The chair accepts seat bearing at 1.5 s, settles at 2 s and holds for
 *    the default second. Both floor plants last through the action.
 * 2. The high seat accepts seat bearing at 1.84 s, settles at 2.3 s and
 *    holds for 0.5 s. The first floor release commits the mount, and
 *    bearing belongs to the carrier from contact through the hold.
 *
 */
describe("everyday seated transitions plan", () => {
  /**
   * Verify admission at the seating rows' public boundary.
   *
   * Scenarios:
   *
   * 1. A seat turned 21 degrees refuses the standing entry on the seat axis.
   * 2. A requested lean on the same backless chair refuses on the back axis.
   * 3. A high seat two leg lengths away refuses for reach on the seat axis.
   *
   */
  async function checkRefusals(): Promise<void> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const seat: IAutoMovieMotionHumanSeated.ISeat = ordinarySeat(body);
    assert.throws(
      () =>
        AutoMovieMotionHumanSeatedTransitions.sit(
          motionActionContext(body, { seat: { ...seat, yaw: 21 } }),
        ),
      refuses("base", "seat"),
    );
    assert.throws(
      () =>
        AutoMovieMotionHumanSeatedTransitions.sit(
          motionActionContext<IAutoMovieMotionHumanSit.IParams>(body, {
            seat,
            back: "lean",
          }),
        ),
      refuses("affordance", "back"),
    );
    assert.throws(
      () =>
        AutoMovieMotionHumanSeatedTransitions.sitCarried(
          motionActionContext(body, {
            seat: {
              ...seat,
              at: {
                ...seat.at,
                y: seat.at.y * 1.25,
                z: -2 * (body.measure.thigh + body.measure.shank),
              },
            },
          }),
        ),
      refuses("reach", "seat"),
    );
  }

  /** A chair at the body's popliteal height just behind the standing heels. */
  function ordinarySeat(
    body: IAutoMovieMotionHumanBody,
  ): IAutoMovieMotionHumanSeated.ISeat {
    return {
      at: {
        x: 0,
        y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
        z: body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z - 0.1,
      },
      yaw: 0,
      depth: 0.45,
    };
  }

  /** Match a seating refusal by cause and input. */
  function refuses(
    kind: AutoMovieMotionHumanRefusal["kind"],
    axis: string,
  ): (error: unknown) => boolean {
    return (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === kind &&
      error.axis === axis;
  }

  /** A seating row's input and expected seconds on the action clock. */
  interface ISeatingRow {
    name: string;
    template: typeof AutoMovieMotionHumanSeatedTransitions.sit;
    params: IAutoMovieMotionHumanSit.IParams;
    carrier?: IAutoMovieMotionHumanProp;
    end: number;
    contact: number;
    seated: number;
  }

  test("Verify the seating rows' clocks, support transfers and cuts", async () => {
    await checkRefusals();
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const chair: IAutoMovieMotionHumanSeated.ISeat = ordinarySeat(body);
    const floor: number = 0.5;
    const raised: IAutoMovieMotionHumanSeated.ISeat = {
      ...chair,
      at: { ...chair.at, y: chair.at.y + floor },
    };
    const raisedEntry: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      { seat: raised },
      {
        at: { x: 0, y: floor, z: 0 },
        supports: [
          {
            part: "leftFoot",
            kind: "plant",
            support: { kind: "ground", height: floor },
          },
          {
            part: "rightFoot",
            kind: "plant",
            support: { kind: "ground", height: floor },
          },
        ],
      },
    );
    assert.ok(
      nclose(
        AutoMovieMotionHumanBase.measureSit(raisedEntry, { seat: raised }).descent,
        2,
      ),
    );
    const carrier: IAutoMovieMotionHumanProp = {
      subject: "platform",
      frame: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {},
      motion(time: number): IAutoMovieRigidTransform {
        return { ...this.frame, position: { x: time * 0.005, y: 0, z: 0 } };
      },
    };
    const rows: readonly ISeatingRow[] = [
      {
        name: "chair",
        template: AutoMovieMotionHumanSeatedTransitions.sit,
        params: { seat: chair },
        end: 3,
        contact: 1.5,
        seated: 2,
      },
      {
        name: "high carrier",
        template: AutoMovieMotionHumanSeatedTransitions.sitCarried,
        params: {
          seat: {
            ...chair,
            at: { ...chair.at, y: chair.at.y * 1.25 },
            carrier: carrier.subject,
          },
          hold: 0.5,
        },
        carrier,
        end: 2.8,
        contact: 1.84,
        seated: 2.3,
      },
    ];

    for (const row of rows) {
      const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams> =
        motionActionContext(body, row.params, {
          props: row.carrier === undefined ? [] : [row.carrier],
        });
      if (row.carrier === undefined) {
        const measured: IAutoMovieMotionHumanBase.ISitMeasure =
          AutoMovieMotionHumanBase.measureSit(context, row.params);
        assert.ok(
          nclose(measured.descent, row.seated),
          `chair's floor-relative descent: expected ${row.seated} s, received ${measured.descent} s`,
        );
      }
      const plan: IAutoMovieMotionHumanPrepared = row.template(context);
      assert.ok(
        nclose(plan.end, row.end),
        `${row.name} duration: expected ${row.end} s, received ${plan.end} s`,
      );
      assert.equal(plan.decisive, "seatContact");
      assert.deepEqual(
        plan.events.map(({ name }): string => name),
        ["commit", "seatContact", "seated"],
      );
      const [commit, contact, seated] = plan.events;
      assert.ok(commit && contact && seated);
      assert.ok(nclose(contact.time, row.contact), `${row.name} seat contact`);
      assert.ok(nclose(seated.time, row.seated), `${row.name} settled`);
      assert.equal(plan.ends?.kind, "seated");
      assert.deepEqual(plan.interrupts.stand?.[0]?.window, {
        start: 0,
        end: "commit",
      });
      assert.deepEqual(plan.interrupts.rise?.[0]?.window, {
        start: "seatContact",
        end: 1,
      });
      assert.deepEqual(plan.interrupts.shift?.[0]?.window, {
        start: "seated",
        end: 1,
      });

      const bearing: IAutoMovieMotionHumanPreparedContact | undefined =
        plan.contacts.find(({ part }): boolean => part === "seat");
      assert.ok(bearing);
      assert.equal(bearing.kind, "seat");
      assert.ok(nclose(bearing.start, row.contact / row.end));
      assert.ok(nclose(bearing.end, 1));
      const floor: IAutoMovieMotionHumanPreparedContact[] = plan.contacts.filter(
        ({ kind, part, support }): boolean =>
          kind === "plant" &&
          (part === "leftFoot" || part === "rightFoot") &&
          support.kind === "ground",
      );
      if (row.carrier === undefined) {
        assert.equal(bearing.support.kind, "ground");
        assert.ok(nclose(commit.time, row.contact));
        assert.deepEqual(
          floor
            .map(({ part }): IAutoMovieMotionHumanPreparedContact["part"] => part)
            .sort((a, b): number => (a < b ? -1 : a > b ? 1 : 0)),
          ["leftFoot", "rightFoot"],
        );
        assert.ok(
          floor.every(
            ({ start, end }): boolean => nclose(start, 0) && nclose(end, 1),
          ),
        );
      } else {
        assert.ok(bearing.support.kind === "prop");
        assert.equal(bearing.support.subject, row.carrier.subject);
        assert.ok(commit.time < row.contact);
        assert.ok(
          floor.some(
            ({ start, end }): boolean =>
              nclose(start, 0) && nclose(end * row.end, commit.time),
          ),
        );
      }
    }
  });
});
