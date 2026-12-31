# Physical inputs

Declare total mass and part shares only for uses that read mass.

State measured mass or actual material density. Never adjust density or volume to reach a target mass.

| Mass | Meaning |
| --- | --- |
| Zero | The part weighs nothing |
| Unknown | The use needs mass but no source gives it |
| Unrequested | No use reads mass |

Keep these states distinct. Report a [missing capability](principle.md#missing-capabilities) if the contract cannot represent unknown mass.

Cite sources for friction, restitution, damping and stiffness on materials that slide, bounce or bend in use. Leave unsourced values unknown.
