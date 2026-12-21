# Scene records

## Compose declarations

Limit a record to its cast, placements, composition, takes, camera and status, composed under [compiler ownership](../../../../.agents/skills/project/SKILL.md#compiler-ownership).

Review each declaration a scene uses under compiler ownership. Report an incorrect one to its owner and test the corrected behavior in the scene.

Import only the roots of packages that the [production scaffold's manifest](../../../../packages/cli/scaffold/production/package.json) declares. A record that reaches internal paths or another package passes in the repository yet describes nothing a production can stage.

## The specification survives a refusal

Write the scene as it should play. When a package refuses it, keep the grip, approach, objects, bodies and timing, and send the package's owner the smallest failing take. Changing inputs until the refusal disappears tests a different scene and hides the defect from every consumer.

Change a record only when the record itself contradicts its stated outcome, and name the input that was wrong.

## Status follows evidence

A scene plays, waits for a missing command, or is planned.

- A composed scene publishes at least one take, and its first take is the scene itself.
- A planned scene has no composition and no take, and names the issues it waits on.
- A waiting scene's `refusedUntil` mark names the open issue that files one of its unbound commands in `MISSING_COMMANDS`. A mark on a scene whose every command is bound sets nothing aside and is a defect, as is a mark whose number is a closed issue or a pull request.

A refusal of a shipped command is no status. The scene keeps playing, fails the bake and shows the refusal as an error until its owner fixes the package.

## Takes on independent axes

A take changes only the seed, the bodies or the skill, and keeps every other choice of the scene. Apply it to a copy, so the scene's own composition stays unchanged for the next take. Choose contrasting takes: another build or skill level exposes laws fitted to one body.
