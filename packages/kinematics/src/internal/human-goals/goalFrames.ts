import type { IAutoMovieMotionFrameTarget as Target } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { effectorSite } from "./effectorSite";
import { handSite } from "./handSite";

export function goalFrames(actions: readonly IHumanAction[], id: string) {
  const sites: Set<string> = new Set();
  const links: Set<string> = new Set();
  let skin: boolean = false;
  function visit(target: Target, owner: string): void {
    if (owner === id && target.type === "place" &&
        (target.name === "segmentSkin" || target.name === "palmSection" ||
         (target.name === "stack" && target.thicknesses !== 0)))
      skin = true;
    if (target.type === "between") {
      visit(target.a, owner);
      visit(target.b, owner);
    } else if (target.type === "place" && owner === id) {
      if (target.name === "shoulder" && target.side)
        links.add(target.side + "UpperArm").add("chest");
      else if (target.name === "restSite") {
        sites.add(target.site);
        links.add(target.carrier);
      } else if (target.name === "palmSection") {
        links.add(target.bone);
      } else if (target.name === "segmentSkin") {
        links.add(target.bone).add(target.child);
      } else if (target.name === "stack") {
        sites.add(target.site);
        links.add(target.side + "UpperArm").add("chest");
        if (target.level !== undefined)
          links.add("hips").add("leftUpperArm").add("rightUpperArm").add(target.side + "LowerArm").add(target.side + "Hand");
        if (target.thicknesses !== 0)
          sites.add(target.side === "left" ? "palmLeft" : "palmRight");
      }
    } else if (target.type === "aimed") {
      visit(target.at, owner);
      visit(target.toward, owner);
      visit(target.roll, owner);
    } else if (target.type === "site") {
      if ((target.entity ?? owner) === id) sites.add(target.site);
    } else if (target.type === "link") {
      if ((target.entity ?? owner) === id) links.add(target.link);
    } else if (target.type === "offset") {
      visit(target.of, owner);
    } else if (target.type === "extended") {
      if (owner === id) {
        const arm = target.limb === "arm";
        links.add(target.side + (arm ? "UpperArm" : "UpperLeg"));
        links.add(target.side + (arm ? "LowerArm" : "LowerLeg"));
        links.add(target.side + (arm ? "Hand" : "Foot"));
      }
      visit(target.of, owner);
    } else if (target.type === "proportional") {
      visit(target.of, owner);
      for (
        const other of
        [target.toward, target.x?.from, target.y?.from, target.z?.from]
      )
        if (other) visit(other, owner);
    } else if (target.type === "turn") {
      visit(target.of, owner);
      visit(target.from, owner);
      visit(target.to, owner);
    } else if (target.type === "meeting") {
      if ("elbows" in target.meeting) {
        const { surface, elbows } = target.meeting;
        for (const pad of [surface, elbows.first, elbows.second])
          if (pad.prop === id) sites.add(pad.point);
      }
      if (
        "at" in target.meeting &&
        target.meeting.at &&
        target.meeting.roles[0]
      )
        visit(target.meeting.at, target.meeting.roles[0].subject);
    } else if (target.type === "surfacePatch") {
      if ("kind" in target.of && target.of.kind === "person") {
        if ((target.of.subject ?? owner) === id) sites.add(target.of.region);
      } else if ("type" in target.of) {
        visit(target.of, owner);
      }
      if (target.placement.type === "depth")
        visit(target.placement.from, owner);
      else if (target.placement.type === "nearest")
        visit(target.placement.toward, owner);
    }
  }
  for (const { row, parts } of actions) {
    for (const part of parts) {
      if (part.type === "lookAt" || part.type === "aim")
        visit(part.props.target, row.performer);
      if (part.type === "custodyMove" || part.type === "moveHeld")
        visit(part.props.frame, row.performer);
      if (part.type === "gripOn" && part.props.target.type === "site") {
        if (
          part.props.target.entity !== undefined &&
          part.props.target.entity !== row.performer
        ) {
          visit(part.props.target, row.performer);
          if (
            row.performer === id &&
            actions.some((other) => other.row.performer === part.props.target.entity)
          )
            sites.add(handSite(part.props.side));
        } else if ((!part.props.target.entity ||
          part.props.target.entity === row.performer) &&
            part.props.take !== true) {
          visit(part.props.target, row.performer);
          if (row.performer === id)
            sites.add(handSite(part.props.side, "palm"));
        }
      }
      if (
        row.performer === id &&
        (part.type === "gripOn" ||
        part.type === "custodyPlace")
      )
        for (const stage of part.props.stages ?? [])
          if (stage.type === "goal") {
            if (
              stage.goal.target.type === "place" &&
              stage.goal.target.name === "carry"
            )
              skin = true;
            visit(stage.goal.target, row.performer);
          }
      if (part.type === "gripOn" && row.performer === id) {
        const at = part.props.use?.at;
        if (at === "mouth" || (typeof at === "object" &&
          at.type === "mouth"))
          sites.add("mouth");
        else if (typeof at === "object" && at.region) sites.add(at.region);
      }
      if (part.type === "limb" && part.props.on)
        visit(part.props.on, row.performer);
      if (part.type === "handSequence")
        for (const key of part.props.keys) for (const digit of key.digits)
          if (digit.type === "contact") visit(digit.target, row.performer);
      if (part.type === "handClose") {
        visit(part.props.target, row.performer);
        if (row.performer === id || part.props.target.entity === id)
          skin = true;
      }
      if (part.type === "gripDrive" || part.type === "gripDriveTool")
        visit(part.props.target, row.performer);
      if (part.type === "drawAcross") {
        visit(part.props.bar, row.performer);
        if (row.performer === id) sites.add(handSite(part.props.side, "grip"));
        if (part.props.elbow?.type === "pole")
          visit(part.props.elbow.target, row.performer);
      }
      if (part.type === "reachPoint") {
        visit(part.props.target, row.performer);
        if (row.performer === id) {
          sites.add(handSite(part.props.side, "indexTip"));
          sites.add(handSite(part.props.side, "palm"));
        }
      }
      if (part.type === "traceSwipe") {
        visit(part.props.screen, row.performer);
        if (row.performer === id)
          sites.add(handSite(part.props.side, "indexPad"));
      }
      if (part.type === "reachFace" && row.performer === id) {
        sites.add(part.props.region);
        sites.add(handSite(part.props.side, part.props.surface));
      }
      if (part.type === "bearingBear") {
        const { effector, target } = part.props;
        if (row.performer === id && effector.type === "hand")
          sites.add(handSite(effector.side, effector.surface));
        visit(target, row.performer);
      }
      if (part.type === "offerLimb" && row.performer === id) {
        const side = part.props.limb.startsWith("left") ? "left" : "right";
        if (part.props.limb.endsWith("Arm")) {
          sites.add(side === "left" ? "forearmLeft" : "forearmRight");
          sites.add(side === "left" ? "wristLeft" : "wristRight");
          sites.add(handSite(side, "palm"));
        }
      }
      if (part.type === "strike" || part.type === "reachStrike") {
        const { limb, windup, bend } = part.props;
        const goal = part.type === "strike" ? part.props : part.props.goal;
        visit(goal.target, row.performer);
        if (windup?.target) visit(windup.target, row.performer);
        if (bend?.type === "pole") visit(bend.target, row.performer);
        if (row.performer === id && limb) {
          const side = limb.startsWith("left") ? "left" : "right";
          const { effector } = goal;
          if (!effector)
            sites.add((limb.endsWith("Arm") ? "palm" : "sole") + (side === "left" ? "Left" : "Right"));
          else if (effector.type === "held") sites.add(handSite(side, "grip"));
          else {
            const site = effectorSite(effector, side);
            if (site) sites.add(site);
          }
        }
      }
      if (part.type === "reachOpenPalmReturn") {
        if (row.performer === id) sites.add(handSite(part.props.side, "palm"));
        visit(part.props.target, row.performer);
      }
      if (part.type === "reachArm") {
        if (part.props.elbow?.type === "pole")
          visit(part.props.elbow.target, row.performer);
        for (const stage of part.props.stages) {
          if (stage.type === "course") continue;
          const effector = stage.type === "goal"
            ? stage.goal.effector
            : stage.effector;
          if (row.performer === id && effector?.type === "hand")
            sites.add(handSite(effector.side, effector.surface));
          if (stage.type === "goal") {
            if (stage.goal.target.type === "meeting" &&
                !("elbows" in stage.goal.target.meeting) &&
                !stage.goal.target.meeting.at &&
                stage.goal.target.meeting.placement) {
              const surface = effector?.type === "hand"
                ? (effector.surface ?? "palm")
                : "palm";
              for (const role of stage.goal.target.meeting.roles) {
                if (role.subject === id) {
                  if (role.side === "left" || role.side === "right") {
                    sites.add(handSite(role.side, surface));
                  } else {
                    sites.add(handSite("left", surface));
                    sites.add(handSite("right", surface));
                  }
                  if (stage.goal.target.meeting.placement.height === "crown")
                    sites.add("crown");
                }
              }
            }
            visit(stage.goal.target, row.performer);
          } else if (stage.type === "trace") visit(stage.frame, row.performer);
          else if (stage.stroke.type === "trace")
            visit(stage.stroke.frame, row.performer);
        }
      }
      if (part.type === "of" && part.props.stroke.type === "between") {
        for (const end of [part.props.stroke.from, part.props.stroke.to]) {
          if (row.performer === id && end.effector.type === "hand")
            sites.add(handSite(end.effector.side, end.effector.surface));
          visit(end.target, row.performer);
        }
      }
      if (part.type === "meetingLink") {
        for (const { effector, kind, on, at } of part.props.holds) {
          if (row.performer === id && effector.type === "hand") {
            sites.add(handSite(effector.side, effector.surface));
            // Closing fingers hold with the palm, whatever surface the effector names.
            if (kind === "grip") sites.add(handSite(effector.side));
          }
          if (at) visit(at, row.performer);
          if (row.performer === id && effector.type === "forearm") {
            sites.add(
              effector.side === "left" ? "forearmLeft" : "forearmRight",
            );
            sites.add(effector.side === "left" ? "wristLeft" : "wristRight");
          }
          visit(on, part.props.partner);
        }
      }
    }
  }
  return { sites: [...sites], links: [...links], skin };
}
