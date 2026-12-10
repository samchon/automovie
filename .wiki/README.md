# .wiki

Live knowledge base of the `campaign/performance` campaign (PR #5016). `.gitignore` ignores `.wiki/`, but this branch force-tracks it for cross-machine handover: stage a new page with `git add -f`, and remove the folder with `git rm -r .wiki` as the campaign's last commit before PR #5016 merges.

Every worker keeps its pages current: correct or delete a stale fact the moment it is disproved, and write a finding when it is verified. Write under the [prompting documentation rules](../.agents/skills/prompting/documentation.md). A stale fact in another owner's page goes to that owner as a Cross-owner request.

## Pages and owners

| Page | Holds | Owner |
| --- | --- | --- |
| `issues/dossier.md` | Verdict, owner and dependencies of every issue; resolved-awaiting-merge table; cross-owner requests | triage-wiki; each request line belongs to its writer and its path owner |
| `architecture/machine-lock.md` | Heavy-run slots on the shared machine | shared: triage-wiki writes the protocol text (the lead's decision, 2026-12-10 09:55), and each worker edits only its own slot lines |
| `architecture/motion-core.md` | Motion-core map, solvers, causes found | motion-core |
| `architecture/motion-core-handover.md` | Motion-core's uncommitted work, findings, designs and open requests at the 12:59 stop | motion-core |
| `architecture/render.md` | Per-frame draw path | render-perf |
| `ci/inventory.md` | CI reds, causes, fixes, campaign-only CI | tests-ci |
| `ci/handover.md` | tests-ci's handover at user order 11: finished work, uncommitted changes, accepted issues, warnings | tests-ci |
| `optimization/plan.md`, `solve-structure.md`, `fail-fast.md`, `rebaseline.md` | Motion solver optimization plan and measurements | motion-core |
| `oss/solver-speed.md`, `oss/precompute-sampling.md` | Open-source solver and prepare-then-sample studies | motion-core |
| `oss/render-readback-and-clone-identity.md` | Readback and clone-identity sources | render-perf |
| `oss/render-pose-face.md` | Sources behind the pose pass's face keypoints (#3542) | render-perf |
| `oss/rigging-standards.md` | Rigging standard of #5055 | motion-visual |
| `oss/scaffold-cli.md` | Sources reused by the CLI and template | scaffold-cli |
| `performance/motion-baseline.md` | Pre-campaign motion test times | motion-core |
| `performance/motion-combat-rows.md` | Cost of the combat rows | motion-combat |
| `performance/motion-everyday-round1.md` | Cost of the everyday exercise rows | motion-everyday |
| `performance/render-findings.md`, `render-gpu-inventory.md`, `render-perf-handover.md` | Render causes, applied changes, GPU inventory; the handover at user order 11 (uncommitted changes, issue states, next steps) | render-perf |
| `performance/scaffold-cli-startup.md` | CLI startup and host costs | scaffold-cli |
| `scaffold/audit.md` | Scaffold and CLI completeness audit | scaffold-cli |
| `scaffold/handover.md` | scaffold-cli's state at user order 11: uncommitted changes, commit plan, issue states | scaffold-cli |
| `visual/inventory.md`, `polygon-man.md`, `archetype-findings.md`, `entity-archetypes.md` | Capture inventory, polygon man, archetype findings | motion-visual |
| `visual/combat-scope.md` | Combat scope, rounds and captures | motion-combat |
| `visual/everyday-exercise-round1.md` | Everyday exercise round | motion-everyday |

## Standing rules for every writer

- Read open-source sources first from the local corpus `D:/github/contributions` (115 repositories at 11:38 KST on 2026-12-10, among them three.js, trajopt, toppra, ruckig, Clarabel.rs, mujoco_mpc, drake, bullet3, fcl, JoltPhysics, ozz-animation, godot, mpfb2 and makehuman; mujoco, dm_control, pinocchio, glTF and vrm-specification are not there). The handover's `d:/github/samchon/contributions` does not exist.
- Type checks run only in CI (user order 6, 2026-12-10): the lead stopped the shared watch at 09:43 KST, so `type.watch.log` no longer updates. Run no `ttsc`, watch or other local type check, and wait for no CI type check.
- Link a page or a repository file by its path relative to the linking page (`../performance/motion-baseline.md`, `../../packages/motions/src/...`), never by a machine path such as `D:/github/...`, which breaks in any other checkout.
- Write no scratch, log or temporary file anywhere in the checkout. `.wiki/` and the gitignored capture folders are the only stores.
- Commit only your own paths with `git commit --only -- <paths>`, retrying while `.git/index.lock` exists. The lead pushes the accumulated commits for CI (user order 7, 2026-12-10).
- Run full test suites only in CI. Locally run only the affected cases, once per development round, batched, under a `machine-lock.md` slot.
- Develop the whole scope, commit it as one batch, then fix from the CI results of the head the lead pushes. Request a campaign-only CI job from tests-ci; every such job is removed before merge (#5033).
- Put a request to another owner under `## Cross-owner requests` in `issues/dossier.md`; the path owner does it and deletes the line. A verified gap with no issue goes there as a request to triage-wiki, which files it and adds its row.
